
import React from 'react';
import { IncidentReport, Severity } from '../types';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';

interface DashboardStatsProps {
  incidents: IncidentReport[];
}

const DashboardStats: React.FC<DashboardStatsProps> = ({ incidents }) => {
  const severityData = [
    { name: 'Critical', value: incidents.filter(i => i.severity === Severity.CRITICAL).length, color: '#ef4444' },
    { name: 'High', value: incidents.filter(i => i.severity === Severity.HIGH).length, color: '#f97316' },
    { name: 'Medium', value: incidents.filter(i => i.severity === Severity.MEDIUM).length, color: '#eab308' },
    { name: 'Low', value: incidents.filter(i => i.severity === Severity.LOW).length, color: '#3b82f6' },
  ];

  const categoryCount = incidents.reduce((acc: any, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + 1;
    return acc;
  }, {});

  const categoryData = Object.keys(categoryCount).map(name => ({
    name,
    value: categoryCount[name]
  }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">Incidents by Severity</h3>
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={severityData}>
              <XAxis dataKey="name" axisLine={false} tickLine={false} fontSize={12} />
              <Tooltip cursor={{fill: 'transparent'}} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {severityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-4">Category Distribution</h3>
        <div className="h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={categoryData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={80}
                paddingAngle={5}
                dataKey="value"
              >
                {categoryData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#6366f1'][index % 5]} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default DashboardStats;
