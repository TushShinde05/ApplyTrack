import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import ApplicationForm from '../components/ApplicationForm';
import ErrorMessage from '../components/ErrorMessage';
import Loader from '../components/Loader';
import useFetch from '../hooks/useFetch';
import { applicationApi } from '../services/api';

export default function EditApplication() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => applicationApi.get(id), [id]);

  if (loading) return <Loader label="Loading application..." />;
  if (error) return <ErrorMessage message={error} onRetry={reload} />;

  const handleSubmit = async (values) => {
    await applicationApi.update(id, values);
    toast.success('Application updated');
    navigate(`/applications/${id}`, { replace: true });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Edit application</h1>
          <p>{data.companyName} - {data.jobRole}</p>
        </div>
      </div>
      <ApplicationForm initial={data} onSubmit={handleSubmit} submitLabel="Save changes" />
    </>
  );
}
