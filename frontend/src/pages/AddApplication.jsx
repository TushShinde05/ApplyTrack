import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import ApplicationForm from '../components/ApplicationForm';
import { applicationApi } from '../services/api';

export default function AddApplication() {
  const navigate = useNavigate();

  const handleSubmit = async (values) => {
    const created = await applicationApi.create(values);
    toast.success('Application added');
    navigate(`/applications/${created._id}`, { replace: true });
  };

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Add application</h1>
          <p>Fields marked with * are required.</p>
        </div>
      </div>
      <ApplicationForm onSubmit={handleSubmit} submitLabel="Add application" />
    </>
  );
}
