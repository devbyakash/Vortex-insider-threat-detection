import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout/Layout';
import Notice from '../components/Common/Notice';

const NotFound = () => {
    const navigate = useNavigate();
    return (
        <Layout title="Page not found">
            <Notice title="There is nothing here" action="Go to the Dashboard" onAction={() => navigate('/')}>
                The address may be wrong, or the page may have moved.
            </Notice>
        </Layout>
    );
};

export default NotFound;
