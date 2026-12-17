import { TaskPageView } from '../components/tasks/TaskPageView.jsx';

export const Pending = () => (
  <TaskPageView
    category="pending"
    title="Pending"
    subtitle="Review all incomplete tasks including overdue items."
  />
);
