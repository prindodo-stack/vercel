import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Users, 
  UserCheck, 
  Utensils, 
  AlertCircle,
  Calendar as CalendarIcon
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format, addDays, addMonths, endOfMonth, eachDayOfInterval, isSunday, isSameDay } from 'date-fns';
import ko from 'date-fns/locale/ko';
import { dataService } from '../services/dataService';
import { EventData, CapacityData, ViewMode } from '../types';

const MetricCard = ({ title, value, subtext, icon, colorClass, alert }: any) => (
  <div className={`bg-white p-6 rounded-xl border border-slate-100 shadow-sm relative overflow-hidden ${alert ? 'ring-2 ring-red-100' : ''}`}>
    <div className="flex justify-between items-start mb-4">
      <div>
        <h3 className="text-sm font-medium text-slate-500 mb-1">{title}</h3>
        <div className="text-3xl font-bold text-slate-800">{value}</div>
      </div>
      <div className={`p-3 rounded-lg ${colorClass} bg-opacity-10`}>
        {React.cloneElement(icon, { className: colorClass.replace('bg-', 'text-'), size: 24 })}
      </div>
    </div>
    <div className="text-sm text-slate-400 font-medium">
      {subtext}
    </div>
  </div>
);

const Dashboard = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>('daily');
  const [events, setEvents] = useState<EventData[]>([]);
  const [capacity, setCapacity] = useState<CapacityData | null>(null);
  const [loading, setLoading] = useState(true);

  // Helper for startOfMonth
  const getStartOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  };

  // Fetch data on date/mode change
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const dateStr = format(currentDate, 'yyyy-MM-dd');
      
      let startStr = dateStr;
      let endStr = dateStr;

      if (viewMode === 'monthly') {
        startStr = format(getStartOfMonth(currentDate), 'yyyy-MM-dd');
        endStr = format(endOfMonth(currentDate), 'yyyy-MM-dd');
      }

      const [eventsData, capacityData] = await Promise.all([
        dataService.getEvents(startStr, endStr),
        dataService.getCapacity(dateStr)
      ]);

      setEvents(eventsData);
      setCapacity(capacityData);
      setLoading(false);
    };

    fetchData();
  }, [currentDate, viewMode]);

  const handlePrev = () => {
    setCurrentDate(prev => viewMode === 'daily' ? addDays(prev, -1) : addMonths(prev, -1));
  };

  const handleNext = () => {
    setCurrentDate(prev => viewMode === 'daily' ? addDays(prev, 1) : addMonths(prev, 1));
  };

  // Derived Metrics
  const metrics = useMemo(() => {
    if (viewMode === 'daily') {
        const totalParticipants = events.reduce((sum, e) => sum + e.totalCount, 0);
        const mealApplicants = events.reduce((sum, e) => sum + e.mealCount, 0);
        const staff = capacity?.staff || 0;
        const max = capacity?.max || 0;
        const remaining = max - staff - mealApplicants;
        
        return {
            totalParticipants,
            mealApplicants,
            staff,
            remaining,
            max
        };
    } else {
        const totalParticipants = events.reduce((sum, e) => sum + e.totalCount, 0);
        const mealApplicants = events.reduce((sum, e) => sum + e.mealCount, 0);
        return {
            totalParticipants,
            mealApplicants,
            staff: 0,
            remaining: 0,
            max: 0
        };
    }
  }, [events, capacity, viewMode]);

  const departmentStats = useMemo(() => {
      const stats: Record<string, { name: string, participants: number, meals: number }> = {};
      events.forEach(e => {
          if (!stats[e.dept]) {
              stats[e.dept] = { name: e.dept, participants: 0, meals: 0 };
          }
          stats[e.dept].participants += e.totalCount;
          stats[e.dept].meals += e.mealCount;
      });
      return Object.values(stats);
  }, [events]);

  const monthlyDays = useMemo(() => {
    if (viewMode !== 'monthly') return [];
    const days = eachDayOfInterval({
        start: getStartOfMonth(currentDate),
        end: endOfMonth(currentDate)
    });
    return days.filter(day => !isSunday(day));
  }, [currentDate, viewMode]);

  const getDayStats = (date: Date) => {
      const dateStr = format(date, 'yyyy-MM-dd');
      const dayEvents = events.filter(e => e.date === dateStr);
      const meals = dayEvents.reduce((acc, e) => acc + e.mealCount, 0);
      const total = dayEvents.reduce((acc, e) => acc + e.totalCount, 0);
      return { meals, total, events: dayEvents };
  };

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4 bg-slate-50 p-1 rounded-lg">
          <button 
            onClick={() => setViewMode('daily')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${viewMode === 'daily' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            일별 보기
          </button>
          <button 
            onClick={() => setViewMode('monthly')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${viewMode === 'monthly' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
          >
            월별 보기
          </button>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={handlePrev} className="p-2 hover:bg-slate-100 rounded-full text-slate-500">
            <ChevronLeft size={24} />
          </button>
          <h2 className="text-xl font-bold text-slate-800 min-w-[180px] text-center">
            {viewMode === 'daily' 
              ? format(currentDate, 'yyyy년 MM월 dd일 (EEE)', { locale: ko }) 
              : format(currentDate, 'yyyy년 MM월', { locale: ko })}
          </h2>
          <button onClick={handleNext} className="p-2 hover:bg-slate-100 rounded-full text-slate-500">
            <ChevronRight size={24} />
          </button>
        </div>
      </div>

      {/* Metrics Cards - Conditional Rendering based on ViewMode */}
      {viewMode === 'daily' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <MetricCard 
                title="총 참여 인원" 
                value={metrics.totalParticipants} 
                subtext="금일 행사 참석자"
                icon={<Users />}
                colorClass="bg-blue-500 text-blue-600"
            />
            <MetricCard 
                title="고정 근무자" 
                value={metrics.staff} 
                subtext="일일 고정 식수 인원"
                icon={<UserCheck />}
                colorClass="bg-indigo-500 text-indigo-600"
            />
            <MetricCard 
                title="급식 신청" 
                value={metrics.mealApplicants} 
                subtext="총 필요 급식 수"
                icon={<Utensils />}
                colorClass="bg-orange-500 text-orange-600"
            />
            <MetricCard 
                title="잔여 정원" 
                value={metrics.remaining} 
                subtext={`총 정원 ${metrics.max}명 중`}
                icon={<AlertCircle />}
                colorClass={metrics.remaining < 0 ? "bg-red-500 text-red-600" : "bg-emerald-500 text-emerald-600"}
                alert={metrics.remaining < 0}
            />
        </div>
      )}
      
      {viewMode === 'monthly' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <MetricCard 
                title="월간 총 참여 인원" 
                value={metrics.totalParticipants} 
                subtext="누적 참석자"
                icon={<Users />}
                colorClass="bg-blue-500 text-blue-600"
            />
            <MetricCard 
                title="월간 총 급식 수" 
                value={metrics.mealApplicants} 
                subtext="누적 급식 식수"
                icon={<Utensils />}
                colorClass="bg-orange-500 text-orange-600"
            />
          </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Department Stats Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-slate-100 shadow-sm">
          <h3 className="text-lg font-bold text-slate-800 mb-6">부서별 통계</h3>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentStats} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{fill: '#64748b'}} axisLine={false} tickLine={false} />
                <YAxis tick={{fill: '#64748b'}} axisLine={false} tickLine={false} />
                <Tooltip 
                    cursor={{fill: '#f1f5f9'}}
                    contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                />
                <Bar dataKey="participants" name="참여 인원" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={30} />
                <Bar dataKey="meals" name="급식 인원" fill="#f97316" radius={[4, 4, 0, 0]} barSize={30} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Event List (Daily) or Summary (Monthly) */}
        <div className="bg-white p-6 rounded-xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
            <h3 className="text-lg font-bold text-slate-800 mb-4">
                {viewMode === 'daily' ? "금일 행사 목록" : "월간 요약"}
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                {viewMode === 'daily' ? (
                    <div className="space-y-4">
                        {events.length === 0 ? (
                            <div className="text-slate-400 text-center py-8">예정된 행사가 없습니다.</div>
                        ) : (
                            events.map(event => (
                                <div key={event.id} className="p-4 bg-slate-50 rounded-lg border border-slate-100 hover:border-blue-200 transition-colors">
                                    <div className="flex justify-between items-start mb-2">
                                        <span className="text-xs font-semibold px-2 py-1 bg-white rounded text-blue-600 border border-slate-200">{event.dept}</span>
                                        <span className="text-xs text-slate-400">{format(new Date(event.updatedAt), 'HH:mm')}</span>
                                    </div>
                                    <h4 className="font-semibold text-slate-800 mb-2">{event.title}</h4>
                                    <div className="flex items-center gap-4 text-sm text-slate-600">
                                        <span className="flex items-center gap-1"><Users size={14}/> {event.totalCount}</span>
                                        <span className="flex items-center gap-1"><Utensils size={14}/> {event.mealCount}</span>
                                    </div>
                                    {event.note && (
                                        <div className="mt-2 text-xs text-slate-500 bg-white p-2 rounded border border-slate-100 italic">
                                            "{event.note}"
                                        </div>
                                    )}
                                </div>
                            ))
                        )}
                    </div>
                ) : (
                    <div className="space-y-2">
                        {/* Simple list of top departments for the month */}
                        {departmentStats.sort((a,b) => b.meals - a.meals).map((stat, idx) => (
                             <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
                                <span className="font-medium text-slate-700">{stat.name}</span>
                                <div className="text-right">
                                    <div className="text-sm font-bold text-slate-800">{stat.meals}명</div>
                                    <div className="text-xs text-slate-500">총 {stat.participants}명</div>
                                </div>
                             </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
      </div>

      {/* Monthly Detail Table */}
      {viewMode === 'monthly' && (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
             <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-800">일별 상세 통계</h3>
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
                        <tr>
                            <th className="px-6 py-4">날짜</th>
                            <th className="px-6 py-4">요일</th>
                            <th className="px-6 py-4">행사</th>
                            <th className="px-6 py-4 text-right">참여 인원</th>
                            <th className="px-6 py-4 text-right">급식 인원</th>
                            <th className="px-6 py-4 text-right">상태</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {monthlyDays.map(day => {
                            const stats = getDayStats(day);
                            const dayStr = format(day, 'EEE', { locale: ko });
                            const isToday = isSameDay(day, new Date());
                            
                            return (
                                <tr key={day.toString()} className={`hover:bg-slate-50 ${isToday ? 'bg-blue-50/50' : ''}`}>
                                    <td className="px-6 py-4 font-medium text-slate-800">{format(day, 'MM/dd')}</td>
                                    <td className="px-6 py-4 text-slate-500">{dayStr}</td>
                                    <td className="px-6 py-4">
                                        <div className="flex -space-x-2 overflow-hidden">
                                            {stats.events.slice(0, 3).map((e, i) => (
                                                <div key={i} className="inline-block h-6 w-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs border-2 border-white" title={e.title}>
                                                    {e.dept.charAt(0)}
                                                </div>
                                            ))}
                                            {stats.events.length > 3 && (
                                                <div className="inline-block h-6 w-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs border-2 border-white">
                                                    +{stats.events.length - 3}
                                                </div>
                                            )}
                                            {stats.events.length === 0 && <span className="text-slate-400 text-xs">-</span>}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-right font-medium">{stats.total}</td>
                                    <td className="px-6 py-4 text-right font-bold text-blue-600">{stats.meals}</td>
                                    <td className="px-6 py-4 text-right">
                                        {/* Simplified status - assuming average capacity is around 250 for now as we don't have daily capacity in this list easily without fetching all */}
                                         <span className={`px-2 py-1 rounded-full text-xs font-medium ${stats.meals > 200 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                            {stats.meals > 200 ? '혼잡' : '여유'}
                                         </span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
             </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;