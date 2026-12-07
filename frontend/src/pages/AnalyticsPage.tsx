import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';
import { getAnalytics } from '../services/api';

export default function AnalyticsPage() {
  const [data, setData] = useState({
    usageData: [
      { name: 'Mon', queries: 0 },
      { name: 'Tue', queries: 0 },
      { name: 'Wed', queries: 0 },
      { name: 'Thu', queries: 0 },
      { name: 'Fri', queries: 0 },
      { name: 'Sat', queries: 0 },
      { name: 'Sun', queries: 0 },
    ],
    sourceData: [
      { name: 'Local Documents', value: 0, color: '#22c55e' },
      { name: 'Online Knowledge', value: 0, color: '#3b82f6' },
    ],
    topicData: [
      { topic: 'No data yet', count: 0 },
    ]
  });

  useEffect(() => {
    getAnalytics().then(analyticsData => {
      setData({
        usageData: analyticsData.usageData,
        sourceData: analyticsData.sourceData,
        topicData: analyticsData.topicData
      });
    }).catch(console.error);
  }, []);

  const { usageData, sourceData, topicData } = data;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500 pb-12">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Analytics</h1>
        <p className="text-slate-500 mt-2">Insights into how your knowledge base is being utilized.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        
        {/* Usage Over Time */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800 mb-6">Queries Over Time</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={usageData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
                <Line type="monotone" dataKey="queries" stroke="#3b82f6" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Source Distribution */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800 mb-6">Answer Sources</h2>
          <div className="h-72 flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={sourceData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {sourceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-3xl font-bold text-slate-800">{sourceData[0]?.value || 0}%</span>
              <span className="text-sm font-medium text-slate-500">Local DB</span>
            </div>
          </div>
        </div>

        {/* Top Topics */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm md:col-span-2">
          <h2 className="text-lg font-bold text-slate-800 mb-6">Most Searched Topics</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topicData} layout="vertical" margin={{top: 0, right: 0, left: 40, bottom: 0}}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} />
                <YAxis dataKey="topic" type="category" axisLine={false} tickLine={false} tick={{fill: '#475569', fontSize: 13, fontWeight: 500}} />
                <Tooltip 
                  cursor={{fill: '#f1f5f9'}}
                  contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="count" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
      </div>
    </div>
  );
}
