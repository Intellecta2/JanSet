import { useEffect, useState } from "react";
import axios from "axios";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { LayoutDashboard, Users, AlertTriangle, ShieldCheck, Activity, Search, Camera, Paperclip } from "lucide-react";

const API_URL = "http://localhost:3000/api";

function AdminLayout() {
  return (
    <div className="flex bg-slate-50 min-h-screen text-slate-800 font-sans">
      <aside className="w-72 bg-[#0b1f3a] text-white flex flex-col hidden md:flex">
        <div className="p-6 border-b border-cyan-500/30">
          <h1 className="text-2xl font-black tracking-tight">JanSetu Admin</h1>
          <p className="text-cyan-400 font-medium">Telemetry Control Center</p>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <NavItem icon={<LayoutDashboard />} label="Dashboard Overview" active />
          <NavItem icon={<AlertTriangle />} label="Active Complaints" />
          <NavItem icon={<Users />} label="Citizen Directory" />
          <NavItem icon={<Camera />} label="DigiLocker Verification" />
          <NavItem icon={<Activity />} label="Kiosk Network Status" />
        </nav>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white p-4 shadow-sm border-b border-slate-200 flex justify-between items-center">
          <div className="relative w-96 ml-4">
            <Search className="absolute left-4 top-3.5 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search complaints, citizens, TXN IDs..."
              className="w-full pl-12 pr-4 py-3 border-2 border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:outline-none focus:border-cyan-500 transition-all font-bold text-slate-700 placeholder-slate-400"
            />
          </div>
          <div className="flex items-center gap-4 pr-6">
            <div className="text-right hidden sm:block">
              <p className="font-extrabold text-sm text-[#0b1f3a]">System Admin</p>
              <p className="text-xs font-bold text-green-600">Zone 4 Command (Active)</p>
            </div>
            <div className="w-12 h-12 bg-gradient-to-tr from-cyan-600 to-blue-600 rounded-full flex items-center justify-center text-white font-black shadow-md border-2 border-white">
              SA
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-8 bg-slate-100/50">
          <Routes>
            <Route path="/" element={<DashboardStats />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active = false }: { icon: any, label: string, active?: boolean }) {
  return (
    <div className={`flex items-center gap-4 p-4 rounded-xl cursor-pointer transition-all font-bold ${active ? 'bg-cyan-600/20 text-cyan-400 border border-cyan-500/20' : 'hover:bg-white/5 text-slate-300'
      }`}>
      {icon}
      <span>{label}</span>
    </div>
  )
}

function DashboardStats() {
  const [stats, setStats] = useState<any>(null);
  const [complaints, setComplaints] = useState<any[]>([]);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 3000); // 3 sec for snappy demo
    return () => clearInterval(interval);
  }, []);

  const fetchData = async () => {
    try {
      const [statsRes, compRes] = await Promise.all([
        axios.get(`${API_URL}/analytics`),
        axios.get(`${API_URL}/complaints`)
      ]);
      setStats(statsRes.data);
      setComplaints(compRes.data);
    } catch (error) {
      console.error("Dashboard fetch failed");
    }
  };

  const updateStatus = async (id: number, status: string) => {
    try {
      await axios.put(`${API_URL}/complaints/${id}/status`, { status });
      fetchData();
    } catch (err) {
      alert("Status update failed");
    }
  }

  if (!stats) return <div className="flex items-center justify-center h-full"><div className="animate-spin rounded-full h-16 w-16 border-b-4 border-cyan-600"></div></div>;

  return (
    <div className="max-w-[1400px] mx-auto space-y-8 animate-in fade-in duration-500 pb-20">

      <div className="flex justify-between items-end bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <h2 className="text-3xl font-black text-[#0b1f3a] tracking-tight">Live Telemetry Center</h2>
          <p className="text-slate-500 font-medium mt-1">Real-time Kiosk network monitoring, AI-routed issues, and civil analytics.</p>
        </div>
        <div className="flex items-center gap-3 px-5 py-2.5 bg-green-50 text-green-700 rounded-xl text-sm font-bold border-2 border-green-200 shadow-sm">
          <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse shadow-[0_0_8px_#22c55e]"></div>
          SYSTEM ONLINE (8/8 KIOSKS)
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <KpiCard title="Network Complaints" value={stats.totalComplaints} desc="+12% from last week" icon={<AlertTriangle strokeWidth={2.5} className="text-amber-500 w-8 h-8" />} border="border-amber-200" />
        <KpiCard title="Resolved Issues" value={stats.resolvedComplaints} desc="84% Resolution Rate" icon={<ShieldCheck strokeWidth={2.5} className="text-green-500 w-8 h-8" />} border="border-green-200" />
        <KpiCard title="Pending Review" value={stats.pendingComplaints} desc="Action Required" icon={<Activity strokeWidth={2.5} className="text-rose-500 w-8 h-8" />} border="border-rose-200" />
        <KpiCard title="Revenue (BBPS)" value={`₹${(stats.totalRevenue || 0).toLocaleString()}`} desc="Today via Kiosks" icon={<LayoutDashboard strokeWidth={2.5} className="text-blue-500 w-8 h-8" />} border="border-blue-200" />
        <KpiCard title="Docs Digitized" value={stats.documentsScanned || 0} desc="Sync: DigiLocker" icon={<Camera strokeWidth={2.5} className="text-purple-500 w-8 h-8" />} border="border-purple-200" />
      </div>

      <div className="bg-white border text-slate-800 border-slate-200 rounded-3xl shadow-lg overflow-hidden mt-8">
        <div className="p-6 border-b border-slate-200 bg-slate-50/50 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <h3 className="text-xl font-black text-[#0b1f3a]">Live Complaint Stream</h3>
            <span className="bg-cyan-100 text-cyan-800 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">AI Intent Active</span>
          </div>
          <button onClick={fetchData} className="text-sm font-bold text-cyan-700 hover:text-white transition-colors border-2 border-cyan-600 hover:bg-cyan-600 px-5 py-2 rounded-xl shadow-sm active:scale-95">Force Refresh</button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-slate-100 text-[#0b1f3a] border-b-2 border-slate-200 uppercase tracking-wider">
              <tr>
                <th className="p-5 font-black text-xs">ID</th>
                <th className="p-5 font-black text-xs">Citizen</th>
                <th className="p-5 font-black text-xs">Assigned Department</th>
                <th className="p-5 font-black text-xs w-[35%]">Description (Bhashini Transcribed)</th>
                <th className="p-5 font-black text-xs">Status</th>
                <th className="p-5 font-black text-xs">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {complaints.length === 0 ? (
                <tr><td colSpan={6} className="p-10 text-center text-slate-500 font-bold text-lg">No complaints registered</td></tr>
              ) : complaints.slice(0, 10).map(c => (
                <tr key={c.id} className="hover:bg-slate-50/80 transition-colors group">
                  <td className="p-5 text-sm font-bold font-mono text-slate-500">C-{c.id.toString().padStart(4, '0')}</td>
                  <td className="p-5 font-extrabold text-slate-800">{c.name}</td>
                  <td className="p-5">
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-[#0b1f3a] bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                      {c.service === 'Auto' ? 'AI Routing...' : c.service}
                    </span>
                  </td>
                  <td className="p-5 text-sm font-medium text-slate-600 line-clamp-2">
                    {c.description}
                    {c.media && JSON.parse(c.media || '[]').length > 0 && (
                      <div className="mt-3 flex items-center gap-2 text-xs font-extrabold text-cyan-700 bg-cyan-50 border border-cyan-200 px-3 py-1.5 rounded-lg w-fit">
                        <Paperclip className="w-4 h-4" /> {JSON.parse(c.media || '[]').length} Media Attachment(s)
                      </div>
                    )}
                  </td>
                  <td className="p-5">
                    <span className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider border-2 shadow-sm inline-block
                           ${c.status === 'Resolved' ? 'bg-green-50 text-green-700 border-green-200' :
                        c.status === 'In Progress' ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-amber-50 text-amber-700 border-amber-200'}
                         `}>
                      {c.status}
                    </span>
                  </td>
                  <td className="p-5">
                    <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      {c.status === 'Pending' && (
                        <button onClick={() => updateStatus(c.id, 'In Progress')} className="text-xs bg-white text-blue-600 px-4 py-2 font-black rounded-xl shadow-sm hover:bg-blue-600 hover:text-white transition-all border-2 border-blue-600 active:scale-95 uppercase tracking-wider">Start</button>
                      )}
                      {c.status === 'In Progress' && (
                        <button onClick={() => updateStatus(c.id, 'Resolved')} className="text-xs bg-white text-green-600 px-4 py-2 font-black rounded-xl shadow-sm hover:bg-green-600 hover:text-white transition-all border-2 border-green-600 active:scale-95 uppercase tracking-wider">Resolve</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function KpiCard({ title, value, desc, icon, border }: any) {
  return (
    <div className={`bg-white p-6 rounded-3xl border-2 ${border} shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all`}>
      <div className="flex justify-between items-start mb-6">
        <div className={`p-4 bg-slate-50 rounded-2xl`}>
          {icon}
        </div>
      </div>
      <h4 className="text-4xl font-black text-[#0b1f3a] mb-1">{value}</h4>
      <p className="text-sm font-extrabold text-slate-800">{title}</p>
      <p className="text-xs font-bold text-slate-400 mt-2 uppercase tracking-wide">{desc}</p>
    </div>
  )
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="*" element={<AdminLayout />} />
      </Routes>
    </Router>
  );
}
