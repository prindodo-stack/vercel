import React, { useState, useEffect } from 'react';
import { Save, Calendar, Users, Briefcase } from 'lucide-react';
import { format } from 'date-fns';
import { dataService } from '../services/dataService';
import { CapacityData } from '../types';

const Settings = () => {
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [capacity, setCapacity] = useState<CapacityData>({
    date: selectedDate,
    max: 0,
    staff: 0,
    updatedAt: ''
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const loadCapacity = async () => {
      const data = await dataService.getCapacity(selectedDate);
      setCapacity(data);
    };
    loadCapacity();
    setMessage('');
  }, [selectedDate]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await dataService.setCapacity(capacity);
    setSaving(false);
    setMessage('설정이 저장되었습니다!');
    setTimeout(() => setMessage(''), 3000);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <h2 className="text-2xl font-bold text-slate-800">정원 관리</h2>
      
      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-lg font-bold text-slate-800">일별 설정</h3>
            <p className="text-slate-500 text-sm mt-1">특정 날짜의 전체 급식 정원과 고정 근무자 수를 설정합니다.</p>
        </div>
        
        <form onSubmit={handleSave} className="p-8 space-y-8">
            {/* Date Selection */}
            <div className="space-y-3">
                <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                    <Calendar size={18} className="text-blue-600" />
                    날짜 선택
                </label>
                <input 
                    type="date" 
                    className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-lg"
                    value={selectedDate}
                    onChange={(e) => {
                        setSelectedDate(e.target.value);
                        setCapacity({...capacity, date: e.target.value});
                    }}
                />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Max Capacity */}
                <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                        <Users size={18} className="text-emerald-600" />
                        전체 급식 정원
                    </label>
                    <div className="relative">
                        <input 
                            type="number" 
                            min="0"
                            required
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-2xl font-bold text-slate-800"
                            value={capacity.max}
                            onChange={(e) => setCapacity({...capacity, max: parseInt(e.target.value)})}
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">명</span>
                    </div>
                    <p className="text-xs text-slate-500">식당에서 수용 가능한 최대 인원입니다.</p>
                </div>

                {/* Fixed Staff */}
                <div className="space-y-3">
                    <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                        <Briefcase size={18} className="text-indigo-600" />
                        고정 근무자 수
                    </label>
                     <div className="relative">
                        <input 
                            type="number" 
                            min="0"
                            required
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-2xl font-bold text-slate-800"
                            value={capacity.staff}
                            onChange={(e) => setCapacity({...capacity, staff: parseInt(e.target.value)})}
                        />
                         <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">명</span>
                    </div>
                    <p className="text-xs text-slate-500">행사와 관계없이 상시 식사하는 고정 인원입니다.</p>
                </div>
            </div>

            {/* Actions */}
            <div className="pt-4 flex items-center justify-between">
                <div className="text-emerald-600 font-medium text-sm">
                    {message}
                </div>
                <button 
                    type="submit" 
                    disabled={saving}
                    className="flex items-center gap-2 px-8 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-bold transition-all shadow-lg shadow-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <Save size={20} />
                    {saving ? '저장 중...' : '설정 저장'}
                </button>
            </div>
        </form>
      </div>

      <div className="bg-blue-50 text-blue-900 p-6 rounded-xl border border-blue-100">
        <h4 className="font-bold mb-2">관리자 가이드</h4>
        <p className="text-sm leading-relaxed opacity-80">
            선택한 날짜에 대한 별도 설정이 없으면 시스템 기본값이 적용됩니다. 
            이곳에서 값을 설정하면 해당 날짜에만 적용되는 규칙이 생성되어 기본값보다 우선 적용됩니다.
        </p>
      </div>
    </div>
  );
};

export default Settings;