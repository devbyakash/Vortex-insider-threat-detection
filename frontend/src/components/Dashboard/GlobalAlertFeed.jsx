import { Link, useNavigate } from 'react-router-dom';
import Icon from '../Common/Icon';
import Info from '../Common/Info';
import RiskBadge from '../Common/RiskBadge';
import { score, signed } from '../../utils/format';

/** The users whose risk grew fastest in the last 7 days. */
const GlobalAlertFeed = ({ users }) => {
    const navigate = useNavigate();
    return (
        <section className="card relative overflow-hidden xl:flex-1 xl:min-h-[178px]">
            {/* Laid over the card, so the list fills the space there is and never makes the page taller */}
            <div className="px-5 sm:px-[27px] pt-5 xl:absolute xl:inset-0 xl:overflow-hidden">
            <h2 className="flex items-center gap-2 text-[21px] font-semibold leading-tight">
                Global Alert Feed
                <Info text="Users whose average risk rose the most in the last 7 days, compared with the 7 days before." />
            </h2>
            <div className="mt-3 border border-line rounded-t-[10px] overflow-x-auto thin-scroll">
                <table className="table">
                    <thead className="bg-[#edf0f0] dark:bg-control">
                        <tr>{['Organizational Identity', 'Risk Score', 'Severity', 'Velocity', 'Analysis'].map((name) => (
                            <th key={name} className="!text-[10px] !py-1.5">{name}</th>
                        ))}</tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user.user_id} className="clickable max-xl:nth-[n+5]:hidden" onClick={() => navigate(`/user/${user.user_id}`)}>
                                <td className="font-mono !text-[10.5px] !py-[2px]">{user.user_id}</td>
                                <td className="font-mono !text-[10.5px] !py-[2px]">{score(user.current_risk, 2)}</td>
                                <td className="!py-[2px]"><RiskBadge level={user.escalation_severity === 'None' ? 'Normal' : user.escalation_severity} className="!py-0 !text-[9px]" /></td>
                                <td className="font-mono !text-[10.5px] !py-[2px]">{signed(user.percent_change)}%</td>
                                <td className="!py-[2px]">
                                    <Link to={`/user/${user.user_id}`} onClick={(event) => event.stopPropagation()} aria-label={`Open ${user.user_id}`} className="inline-block px-1 align-middle"><Icon name="arrow-right-small" /></Link>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            </div>
            <div className="xl:absolute inset-x-0 bottom-0 xl:h-14 flex items-end justify-center py-2 xl:bg-gradient-to-t from-card from-35% to-transparent pointer-events-none">
                <Link to="/trajectories" className="pointer-events-auto flex flex-col items-center gap-0.5 text-[10px] font-semibold text-muted hover:underline">
                    View more <Icon name="arrow-more" className="rotate-90" />
                </Link>
            </div>
        </section>
    );
};

export default GlobalAlertFeed;
