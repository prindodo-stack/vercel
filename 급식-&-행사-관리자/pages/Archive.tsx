import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, Edit2, FileSpreadsheet, X, Filter } from 'lucide-react';
import { format } from 'date-fns';
import * as XLSX from 'xlsx';
import { dataService } from '../services/dataService';
import { EventData } from '../types';

const Archive = () => {
  const [events, setEvents] = useState<EventData[]>([]);
  const [filteredEvents, setFilteredEvents] = useState<EventData[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventData | null>(null);

  // Form State
  const [formData, setFormData] = useState<Partial<EventData>>({
    date: format(new Date(), 'yyyy-MM-dd'),
    dept: '',
    title: '',
    totalCount: 0,
    mealCount: 0,
    note: ''
  });

  const loadEvents = async () => {
    const data = await dataService.getAllEvents();
    // Sort by date descending
    const sorted = data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    setEvents(sorted);
    setFilteredEvents(sorted);
  };

  useEffect(() => {
    loadEvents();
  }, []);

  useEffect(() => {
    const term = searchTerm.toLowerCase();
    const filtered = events.filter(e => 
      e.title.toLowerCase().includes(term) || 
      e.dept.toLowerCase().includes(term) ||
      e.date.includes(term)
    );
    setFilteredEvents(filtered);
  }, [searchTerm, events]);

  const handleDelete = async (id: string) => {
    if (window.confirm('이 기록을 삭제하시겠습니까?')) {
      await dataService.deleteEvent(id);
      loadEvents();
    }
  };

  const handleEdit = (event: EventData) => {
    setEditingEvent(event);
    setFormData(event);
    setIsModalOpen(true);
  };

  const handleAddNew = () => {
    setEditingEvent(null);
    setFormData({
        date: format(new Date(), 'yyyy-MM-dd'),
        dept: '',
        title: '',
        totalCount: 0,
        mealCount: 0,
        note: ''
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingEvent) {
      await dataService.updateEvent({ ...formData, id: editingEvent.id } as EventData);
    } else {
      await dataService.addEvent(formData as Omit<EventData, 'id' | 'updatedAt'>);
    }
    setIsModalOpen(false);
    loadEvents();
  };

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const bstr = evt.target?.result;
      const wb = XLSX.read(bstr, { type: 'binary' });
      const wsname = wb.SheetNames[0];
      const ws = wb.Sheets[wsname];
      const data = XLSX.utils.sheet_to_json(ws, { header: 1 });
      
      // Assume Row 0 is header: Date, Dept, Title, Total, Meal, Note
      // Skip row 0
      const newEvents: any[] = [];
      for (let i = 1; i < data.length; i++) {
        const row: any = data[i];
        if (!row || row.length === 0) continue;
        
        // Simple mapping, adjust index based on requirement
        // 0: Date, 1: Dept, 2: Title, 3: Total, 4: Meal, 5: Note
        if (row[0]) {
            // Check if date is Excel serial number
            let dateVal = row[0];
            if (typeof dateVal === 'number') {
                const dateObj = new Date(Math.round((dateVal - 25569)*86400*1000));
                dateVal = format(dateObj, 'yyyy-MM-dd');
            }

            newEvents.push({
                date: dateVal,
                dept: row[1] || '부서미상',
                title: row[2] || '가져온 행사',
                totalCount: Number(row[3]) || 0,
                mealCount: Number(row[4]) || 0,
                note: row[5] || ''
            });
        }
      }

      if (newEvents.length > 0) {
        await dataService.bulkAddEvents(newEvents);
        loadEvents();
        setIsExcelModalOpen(false);
        alert(`${newEvents.length}건의 데이터가 성공적으로 등록되었습니다.`);
      }
    };
    reader.readAsBinaryString(file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">행사 기록 관리</h2>
        <div className="flex gap-3">
          <button 
            onClick={() => setIsExcelModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors font-medium shadow-sm"
          >
            <FileSpreadsheet size={18} />
            <span>엑셀 일괄 등록</span>
          </button>
          
          <button 
            onClick={handleAddNew}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-800 font-medium transition-colors px-4 py-2"
          >
            <Plus size={20} />
            기록 추가
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-4">
            <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                    type="text" 
                    placeholder="행사명, 부서명 또는 날짜로 검색..." 
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
                <Filter size={16} />
                <span>총 {filteredEvents.length}건 검색됨</span>
            </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 font-medium border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 w-32">날짜</th>
                <th className="px-6 py-4 w-40">부서</th>
                <th className="px-6 py-4">행사명</th>
                <th className="px-6 py-4 w-24 text-center">참여</th>
                <th className="px-6 py-4 w-24 text-center">급식</th>
                <th className="px-6 py-4 w-48">비고</th>
                <th className="px-6 py-4 w-24 text-center">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
                {filteredEvents.map((event) => (
                    <tr key={event.id} className="hover:bg-slate-50 group">
                        <td className="px-6 py-4 font-medium text-slate-700">{event.date}</td>
                        <td className="px-6 py-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                                {event.dept}
                            </span>
                        </td>
                        <td className="px-6 py-4 text-slate-800 font-medium">{event.title}</td>
                        <td className="px-6 py-4 text-center text-slate-600">{event.totalCount}</td>
                        <td className="px-6 py-4 text-center text-slate-600 font-bold">{event.mealCount}</td>
                        <td className="px-6 py-4 text-slate-500 truncate max-w-xs">{event.note}</td>
                        <td className="px-6 py-4 text-center">
                            <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => handleEdit(event)} className="p-1 text-slate-400 hover:text-blue-600 transition-colors">
                                    <Edit2 size={16} />
                                </button>
                                <button onClick={() => handleDelete(event.id)} className="p-1 text-slate-400 hover:text-red-600 transition-colors">
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </td>
                    </tr>
                ))}
                {filteredEvents.length === 0 && (
                    <tr>
                        <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                            검색 결과가 없습니다.
                        </td>
                    </tr>
                )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in duration-200">
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h3 className="text-lg font-bold text-slate-800">{editingEvent ? '행사 수정' : '새 행사 등록'}</h3>
                    <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={20} />
                    </button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">날짜</label>
                            <input 
                                type="date" 
                                required
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.date}
                                onChange={e => setFormData({...formData, date: e.target.value})}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">부서</label>
                            <input 
                                type="text" 
                                required
                                placeholder="예: 영업팀"
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.dept}
                                onChange={e => setFormData({...formData, dept: e.target.value})}
                            />
                        </div>
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase">행사명</label>
                        <input 
                            type="text" 
                            required
                            placeholder="예: 월간 업무 보고"
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            value={formData.title}
                            onChange={e => setFormData({...formData, title: e.target.value})}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">참여 인원</label>
                            <input 
                                type="number" 
                                min="0"
                                required
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.totalCount}
                                onChange={e => setFormData({...formData, totalCount: parseInt(e.target.value)})}
                            />
                        </div>
                        <div className="space-y-1">
                            <label className="text-xs font-semibold text-slate-500 uppercase">급식 인원</label>
                            <input 
                                type="number" 
                                min="0"
                                required
                                className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                value={formData.mealCount}
                                onChange={e => setFormData({...formData, mealCount: parseInt(e.target.value)})}
                            />
                        </div>
                    </div>
                    <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-500 uppercase">비고</label>
                        <textarea 
                            rows={3}
                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                            value={formData.note}
                            onChange={e => setFormData({...formData, note: e.target.value})}
                        />
                    </div>
                    <div className="pt-4 flex justify-end gap-3">
                        <button 
                            type="button"
                            onClick={() => setIsModalOpen(false)}
                            className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg font-medium transition-colors"
                        >
                            취소
                        </button>
                        <button 
                            type="submit" 
                            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-sm shadow-blue-200"
                        >
                            저장
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* Excel Import Modal */}
      {isExcelModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
                 <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
                    <h3 className="text-lg font-bold text-slate-800">일괄 등록</h3>
                    <button onClick={() => setIsExcelModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X size={20} />
                    </button>
                </div>
                <div className="p-6">
                    <div className="bg-blue-50 text-blue-900 p-4 rounded-lg mb-6">
                        <h4 className="font-semibold mb-2 flex items-center gap-2">
                            <AlertCircleIcon size={16} />
                            작성 가이드
                        </h4>
                        <p className="text-sm opacity-90 mb-2">엑셀 파일의 열 순서가 아래와 같은지 확인해주세요:</p>
                        <ol className="list-decimal list-inside text-sm font-medium space-y-1 ml-1">
                            <li>날짜 (YYYY-MM-DD)</li>
                            <li>부서</li>
                            <li>행사명</li>
                            <li>참여 인원 (숫자)</li>
                            <li>급식 인원 (숫자)</li>
                            <li>비고 (선택)</li>
                        </ol>
                    </div>
                    
                    <label className="block w-full cursor-pointer">
                        <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center hover:border-blue-500 hover:bg-blue-50 transition-all group">
                            <FileSpreadsheet className="text-slate-400 group-hover:text-blue-500 mb-2 transition-colors" size={40} />
                            <span className="text-sm font-medium text-slate-600 group-hover:text-blue-600">.xlsx 파일을 선택하여 업로드하세요</span>
                        </div>
                        <input 
                            type="file" 
                            accept=".xlsx" 
                            className="hidden" 
                            onChange={handleExcelUpload}
                        />
                    </label>
                </div>
            </div>
          </div>
      )}
    </div>
  );
};

// Helper Icon for the modal
const AlertCircleIcon = ({ size }: { size: number }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
);

export default Archive;