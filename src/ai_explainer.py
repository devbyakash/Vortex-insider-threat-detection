"""
Explains an alert in a few simple sentences.

The facts come from the event and the user's own history, and a fixed text made from them
always works. A small language model on this PC (Ollama) may rewrite that text to read better.
Its version is used only if every number and fact survived. It never sees who the user is,
never decides how risky something is, and nothing is sent over the internet.
"""

import http.client
import ipaddress
import json
import logging
import os
import re
import threading
import urllib.error
import urllib.request
from collections import OrderedDict
from dataclasses import dataclass
from typing import Any, Callable, Dict, List, Optional, Set, Tuple
from urllib.parse import urlsplit

import pandas as pd

logger = logging.getLogger("vortex.ai")

MODEL = os.environ.get("VORTEX_LLM", "llama3.2:3b")               # "off" switches it off
OLLAMA = os.environ.get("VORTEX_OLLAMA", "http://127.0.0.1:11434")
TIMEOUT = 180                      # Loading the model on a busy 8 GB PC can take a minute
KEEP_LOADED = "2m"                 # Then its 2 GB of memory is free again
OPTIONS = {"num_ctx": 2048, "stop": ["\n"]}
TRIES = 2
REMEMBER = 500                     # Finished explanations kept in memory

WORK_HOURS = ("08:00", "18:00")    # As in feature_engineer.py
MANY_FILES, BIG_UPLOAD_MB = 15, 10  # Below this, an amount isn't worth mentioning
SOMEONE = "The user"

PROMPT = """Turn the notes below into a short story for a manager who knows nothing about computers. Use simple, everyday words.

Rules:
- Use every note, in the same order. Copy every number, time and unit exactly.
- Keep clear which number is from this time and which is the usual one.
- Only say what the notes say: no reasons, guesses, advice or opinions.
- Call the person "The user" or "they".
- Write only the sentences.

Example notes:
{example_notes}
Example answer:
{example}

Notes:
{notes}
Answer:"""


class Unavailable(Exception):
    """The model can't be reached or didn't answer in time."""


@dataclass(frozen=True)
class Fact:
    kind: str
    text: str                      # A full sentence, for the fixed text
    note: str                      # The same in short, for the model
    now: Tuple[str, ...] = ()      # Numbers from this event
    usual: Tuple[str, ...] = ()    # Numbers that describe what's normal


# --- Facts ---

def size(mb: float) -> str:
    if mb >= 1000:
        return f"{mb / 1000:.1f} GB"
    return f"{mb:.0f} MB" if mb >= 10 else f"{mb:.1f} MB"


def facts_of(event: Dict[str, Any], history: pd.DataFrame) -> List[Fact]:
    """What stands out about an event. `history` holds the events of the same user."""
    time = pd.Timestamp(event['timestamp'])
    facts = []

    if event.get('is_off_hours'):
        clock = time.strftime('%H:%M')
        facts.append(Fact('hours', f"{SOMEONE} was active at {clock}, outside normal hours ({WORK_HOURS[0]} to {WORK_HOURS[1]}).",
                          f"time: active at {clock}, outside normal hours ({WORK_HOURS[0]} to {WORK_HOURS[1]})",
                          (clock,), WORK_HOURS))
    if event.get('is_weekend'):
        facts.append(Fact('weekend', f"It happened on a {time.day_name()}, at the weekend.",
                          f"day: {time.day_name()}, at the weekend"))

    files, usual_files = int(event['file_access_count']), int(round(history['file_access_count'].median()))
    if files >= MANY_FILES and files > 2 * usual_files:
        facts.append(Fact('files', f"{SOMEONE} opened {files} files, while they usually open about {usual_files}.",
                          f"files opened: {files} (usually about {usual_files})",
                          (str(files),), (str(usual_files),)))
    if event.get('sensitive_file_access'):
        facts.append(Fact('sensitive', f"{SOMEONE} opened sensitive files.", "some of the files were sensitive"))

    upload, usual_upload = float(event['upload_size_mb']), float(history['upload_size_mb'].median())
    if upload >= BIG_UPLOAD_MB and upload > 3 * usual_upload:
        facts.append(Fact('upload', f"{SOMEONE} uploaded {size(upload)} of data, while they usually upload about {size(usual_upload)}.",
                          f"data uploaded: {size(upload)} (usually about {size(usual_upload)})",
                          (size(upload),), (size(usual_upload),)))
    if event.get('external_ip_connection'):
        facts.append(Fact('outside', f"{SOMEONE} connected to an address outside the company.",
                          "connected to an address outside the company"))

    before = max(event.get('event_count_24h_zscore') or 0, event.get('total_files_24h_zscore') or 0)
    if before > 2:
        facts.append(Fact('busy', "The 24 hours before this were busier than usual for them.",
                          "the 24 hours before this: busier than usual for them", ("24",)))
    return facts


def summary(facts: List[Fact], level: str) -> str:
    """The fixed text: always correct, but a bit stiff."""
    if not facts:
        return (f"{SOMEONE} did normal things at a normal time. Nothing stands out." if level == 'Low' else
                f"No single action stands out. It was the mix of small things that was a little unusual for {SOMEONE.lower()}.")
    texts = [facts[0].text] + [re.sub(rf"^{SOMEONE} was\b", "They were", f.text) for f in facts[1:]]
    said = texts[0].startswith(SOMEONE)
    for i in range(1, len(texts)):
        if texts[i].startswith(SOMEONE):
            texts[i] = ("They" if said else SOMEONE) + texts[i][len(SOMEONE):]
            said = True
    return " ".join(texts)


def meaning(facts: List[Fact], level: str) -> str:
    """Why someone should care. Fixed texts, so the model can't accuse anyone."""
    kinds = {f.kind for f in facts}
    if level == 'Low':
        return "This looks like normal work. There is nothing you need to do."
    if 'upload' in kinds and kinds & {'sensitive', 'files', 'outside'}:
        why = "Opening files and then sending out a lot of data is what copying company data can look like."
    elif 'upload' in kinds:
        why = "A lot of data left this computer at once, so it is worth knowing where it went."
    elif 'sensitive' in kinds:
        why = "Sensitive files should only be opened by people who need them for their work."
    elif 'files' in kinds:
        why = "Opening many files at once can mean that someone is collecting or searching for something."
    elif 'hours' in kinds:
        why = "Working at an unusual time is not wrong, but it is when fewer people would notice a problem."
    else:
        why = "It is different from what this user normally does."
    return f"{why} There may be a good reason for it, so ask before you decide anything."


def prompt_for(facts: List[Fact]) -> str:
    """The example has the same kinds of facts as the event, so the model can't copy one that isn't there."""
    kinds = [f.kind for f in facts]
    day = 'Saturday' if any('Sunday' in f.note for f in facts) else 'Sunday'
    notes = {'hours': "time: active at 21:10, outside normal hours (08:00 to 18:00)", 'weekend': f"day: {day}, at the weekend",
             'files': "files opened: 75 (usually about 9)", 'sensitive': "some of the files were sensitive",
             'upload': "data uploaded: 480 MB (usually about 3.1 MB)", 'outside': "connected to an address outside the company",
             'busy': "the 24 hours before this: busier than usual for them"}
    story = []
    if 'hours' in kinds:
        story.append(f"was working at 21:10{f' on a {day}, at the weekend' * ('weekend' in kinds)}, when normal hours are 08:00 to 18:00.")
    elif 'weekend' in kinds:
        story.append(f"was working on a {day}, at the weekend.")
    if 'files' in kinds:
        story.append(f"opened 75 files{', some of them sensitive' * ('sensitive' in kinds)}, but they usually open about 9.")
    elif 'sensitive' in kinds:
        story.append("opened sensitive files.")
    if 'upload' in kinds:
        story.append("uploaded 480 MB of data, but they usually upload about 3.1 MB.")
    if 'outside' in kinds:
        story.append("connected to an address outside the company.")
    story = [("They " if i else f"{SOMEONE} ") + text for i, text in enumerate(story)]
    if 'busy' in kinds:
        story.append("The 24 hours before this were busier than usual for them.")
    return PROMPT.format(example_notes="\n".join(f"- {notes[k]}" for k in kinds), example=" ".join(story),
                         notes="\n".join(f"- {f.note}" for f in facts))


# --- Checking the model's text ---

NUMBER = re.compile(r"\d{1,2}:\d\d|\d+(?:,\d{3})*(?:\.\d+)?(?:\s*(?:[KMGT]B\b|%))?")
USUAL = re.compile(r"\b(?:usual|usually|normal|normally|typical|typically|average|than|compared)\b", re.I)
# Besides the words of the event's own facts, only these may be used. So the model can't bring in
# anything new, such as a place, a reason or an accusation.
PLAIN_WORDS = set("""
    a about active activity after all also an and are around as at been but by day did during each for from had has have
    in into is it its later many more much of on one or person same some than that the their them then there these they
    this those time to total user was were when which while who with worked working using used office computer
    normal normally usual usually typical typically average compared amount only just
    open opens opened opening upload uploads uploaded uploading connect connected connection made
""".split())
MENTIONS = {
    'hours': r"hours|late|early|time", 'weekend': r"weekend|saturday|sunday", 'files': r"\bfiles?\b", 'sensitive': r"\bsensitive\b",
    'upload': r"\bupload|\bsent\b|\bsen[dt]", 'outside': r"outside (?:of )?(?:the|their|our) (?:company|office|organi[sz]ation)|external",
    'busy': r"\bbus(?:y|ier)\b",
}
def _numbers(text: str) -> List[Tuple[str, int]]:
    return [(re.sub(r"\s*([KMGT]B|%)$", r" \1", m[0].replace(",", ""), flags=re.I), m.start()) for m in NUMBER.finditer(text)]


def problem_with(text: str, facts: List[Fact]) -> Optional[str]:
    """Why the model's text can't be shown, or None if it can."""
    sentences = [s for s in re.split(r"(?<=[.!?])\s+", text) if s]
    if not text.endswith("."):
        return "not finished"
    if len(sentences) > 6 or len(text.split()) > 100:
        return "too long"
    if re.search(r"[\n*#<>{}\[\]`|?!]|https?:|\b(?:facts?|notes?)\b", text, re.I):
        return "not plain sentences"

    told = set(re.findall(r"[a-z']+", " ".join(f"{f.text} {f.note}" for f in facts).lower()))
    if new := [w for w in re.findall(r"[a-z'-]+", text.lower()) if w not in told | PLAIN_WORDS]:
        return f"adds something: {new[0]}"
    kinds = {f.kind for f in facts}
    for kind, words in (('files', r"\bopen\w*"), ('upload', r"\bupload\w*"), ('outside', r"\bconnect\w*")):
        if kind not in kinds and not (kind == 'files' and 'sensitive' in kinds) and re.search(words, text, re.I):
            return f"adds something: {kind}"

    now: Set[str] = {n for f in facts for n in f.now}
    usual: Set[str] = {n for f in facts for n in f.usual}
    used = _numbers(text)
    if wrong := {n for n, _ in used} - now - usual:
        return f"number not in the facts: {sorted(wrong)[0]}"
    needed = now | {n for f in facts if f.kind != 'hours' for n in f.usual}
    if missing := needed - {n for n, _ in used}:
        return f"leaves out a number: {sorted(missing)[0]}"
    for f in facts:
        if not re.search(MENTIONS[f.kind], text, re.I):
            return f"leaves out: {f.kind}"
        # An amount and its usual amount belong in one sentence, or in neighbours
        for number in f.now if f.usual and f.kind != 'hours' else ():
            at = next(i for i, s in enumerate(sentences) if number in {n for n, _ in _numbers(s)})
            nearby = {n for s in sentences[max(at - 1, 0):at + 2] for n, _ in _numbers(s)}
            if not set(f.usual) <= nearby:
                return f"separates {number} from what's usual"

    # "76 files, usually 6" must not turn into "6 files, usually 76"
    for sentence in sentences:
        found = _numbers(sentence)
        cues = [m.start() for m in USUAL.finditer(sentence)]
        for number, at in found:
            if number in usual - now and not cues:
                return f"doesn't say this is the usual amount: {number}"
        for cue in cues:
            after = next((n for n, at in found if at > cue), None)
            before = next((n for n, at in reversed(found) if at < cue), None)
            near = after or before
            # "18:49, outside normal hours" has no usual amount after it
            clock = near and ":" in near and re.match(r"normal (?:\w+ )?hours", sentence[cue:], re.I)
            if near and near not in usual and near != "24" and not clock:
                return f"mixes up what's usual: {near}"
    for f in facts:
        if f.kind == 'files' and not re.search(rf"\b{f.now[0]}\s+(?:\w+\s+){{0,2}}files?\b", text, re.I):
            return f"counts something else: {f.now[0]}"
    return None


def first_good(text: str, facts: List[Fact]) -> Tuple[str, Optional[str]]:
    """The model may ramble on after a good answer, so keep only the sentences needed for every fact."""
    for end in re.finditer(r"\.(?=\s|$)", text):
        if problem_with(text[:end.end()], facts) is None:
            return text[:end.end()], None
    return text, problem_with(text, facts)


def tidy(text: str) -> str:
    text = re.sub(r"\s+", " ", text.replace("’", "'")).strip().strip('"').strip()
    return re.sub(r"^(?:Answer|Here (?:is|are)[^:.]*):\s*", "", text, flags=re.I)


# --- The model ---

def connect(url: str = OLLAMA, model: str = MODEL) -> Optional[Callable[[str, int, int], str]]:
    """A function that asks the model, or None if it's switched off."""
    if not model or model.lower() == "off":
        return None
    host = urlsplit(url).hostname or ""
    try:
        local = host == "localhost" or ipaddress.ip_address(host).is_loopback
    except ValueError:
        local = False
    if not local or "cloud" in model.lower():
        raise ValueError("The model must run on this PC, because alerts are private")
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))  # Never through a proxy

    def ask(prompt: str, attempt: int, limit: int) -> str:
        body = {"model": model, "prompt": prompt, "stream": False, "keep_alive": KEEP_LOADED,
                "options": {**OPTIONS, "num_predict": limit, "temperature": 0.4 * attempt, "seed": attempt}}
        request = urllib.request.Request(f"{url.rstrip('/')}/api/generate", json.dumps(body).encode(),
                                         {"Content-Type": "application/json"})
        try:
            with opener.open(request, timeout=TIMEOUT) as reply:
                return str(json.load(reply)["response"])
        except urllib.error.HTTPError as error:
            raise Unavailable(f"Ollama said {error.code}: {error.read(300).decode(errors='replace')}") from None
        except (OSError, ValueError, KeyError, TypeError, http.client.HTTPException) as error:
            raise Unavailable(str(error) or type(error).__name__) from None

    return ask


class AlertExplainer:
    """Writes one explanation at a time and remembers the finished ones."""

    def __init__(self, ask: Optional[Callable[[str, int, int], str]]):
        self.ask = ask
        self._done: "OrderedDict[Tuple[Fact, ...], str]" = OrderedDict()
        self._lock = threading.Lock()

    def _rewrite(self, facts: List[Fact]) -> Tuple[Optional[str], Optional[str]]:
        """The model's text, or None and why not."""
        key = tuple(facts)
        with self._lock:           # A second click waits, then finds the finished text
            if key in self._done:
                self._done.move_to_end(key)
                return self._done[key], None
            prompt = prompt_for(facts)
            for attempt in range(TRIES):
                try:
                    text = tidy(self.ask(prompt, attempt, 40 + 28 * len(facts)))
                except Unavailable as error:
                    logger.warning("The language model can't be used: %s", error)
                    return None, 'unavailable'
                text, problem = first_good(text, facts)
                if problem is None:
                    self._done[key] = text
                    while len(self._done) > REMEMBER:
                        self._done.popitem(last=False)
                    return text, None
                logger.info("AI text refused (%s): %s", problem, text)
        return None, 'refused'

    def explain(self, event: Dict[str, Any], history: pd.DataFrame) -> Dict[str, Any]:
        level = event['risk_level']
        facts = facts_of(event, history)
        text, reason = None, None
        if len(facts) < 2:         # The fixed text is one simple sentence already
            reason = 'short'
        elif self.ask is None:
            reason = 'off'
        else:
            text, reason = self._rewrite(facts)
        name = re.sub(r"^user_", "User ", str(event['user_id']))
        written = re.sub(rf"\b{SOMEONE}\b", lambda _: name, text or summary(facts, level), count=1, flags=re.I)
        return {'event_id': str(event['event_id']), 'summary': written, 'meaning': meaning(facts, level),
                'by_ai': text is not None, 'reason': reason}
