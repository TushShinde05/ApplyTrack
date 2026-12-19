import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { STATUS_COLORS } from '../utils/constants';

/** Donut chart of application statuses with a text legend (so colour is never the only signal). */
export default function StatusChart({ distribution }) {
  const data = distribution.filter((d) => d.count > 0);
  const total = distribution.reduce((s, d) => s + d.count, 0);

  if (total === 0) return <p className="muted">Add an application to see your status breakdown.</p>;

  return (
    <div>
      <div style={{ width: '100%', height: 220 }}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="count" nameKey="status" innerRadius={58} outerRadius={90} paddingAngle={2} stroke="none">
              {data.map((d) => <Cell key={d.status} fill={STATUS_COLORS[d.status]} />)}
            </Pie>
            <Tooltip formatter={(value, name) => [value, name]} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="legend">
        {distribution.map((d) => (
          <span key={d.status}><i style={{ background: STATUS_COLORS[d.status] }} />{d.status}: <strong>{d.count}</strong></span>
        ))}
      </div>
    </div>
  );
}
