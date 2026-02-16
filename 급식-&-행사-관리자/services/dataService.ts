import { EventData, CapacityData } from '../types';

// Helper to generate UUID
const uuidv4 = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Initial Mock Data
const INITIAL_EVENTS: EventData[] = [
  { id: uuidv4(), date: '2024-05-20', dept: '인사팀', title: '신규 입사자 교육', totalCount: 15, mealCount: 15, note: '채식 2명 포함', updatedAt: new Date().toISOString() },
  { id: uuidv4(), date: '2024-05-20', dept: '개발팀', title: '스프린트 회의', totalCount: 20, mealCount: 18, note: '', updatedAt: new Date().toISOString() },
  { id: uuidv4(), date: '2024-05-21', dept: '마케팅팀', title: '2분기 전략 워크샵', totalCount: 10, mealCount: 10, note: '', updatedAt: new Date().toISOString() },
  { id: uuidv4(), date: '2024-05-21', dept: '영업팀', title: '외부 고객 미팅', totalCount: 5, mealCount: 0, note: '음료만 준비', updatedAt: new Date().toISOString() },
];

const INITIAL_CAPACITY: CapacityData[] = [
  { date: 'default', max: 300, staff: 50, updatedAt: new Date().toISOString() }, // Default fallback
  { date: '2024-05-20', max: 300, staff: 55, updatedAt: new Date().toISOString() },
];

class DataService {
  private events: EventData[];
  private capacity: CapacityData[];

  constructor() {
    // Load from local storage or use initial data
    const storedEvents = localStorage.getItem('events');
    const storedCapacity = localStorage.getItem('capacity');

    this.events = storedEvents ? JSON.parse(storedEvents) : INITIAL_EVENTS;
    this.capacity = storedCapacity ? JSON.parse(storedCapacity) : INITIAL_CAPACITY;
  }

  private save() {
    localStorage.setItem('events', JSON.stringify(this.events));
    localStorage.setItem('capacity', JSON.stringify(this.capacity));
  }

  // Event Methods
  async getEvents(startDate?: string, endDate?: string): Promise<EventData[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        if (!startDate || !endDate) return resolve(this.events);
        const filtered = this.events.filter(e => e.date >= startDate && e.date <= endDate);
        resolve(filtered);
      }, 300); // Simulate network latency
    });
  }

  async getAllEvents(): Promise<EventData[]> {
     return new Promise(resolve => setTimeout(() => resolve(this.events), 300));
  }

  async addEvent(event: Omit<EventData, 'id' | 'updatedAt'>): Promise<EventData> {
    return new Promise((resolve) => {
      const newEvent: EventData = {
        ...event,
        id: uuidv4(),
        updatedAt: new Date().toISOString()
      };
      this.events.push(newEvent);
      this.save();
      setTimeout(() => resolve(newEvent), 300);
    });
  }

  async updateEvent(event: EventData): Promise<EventData> {
    return new Promise((resolve) => {
      const index = this.events.findIndex(e => e.id === event.id);
      if (index !== -1) {
        this.events[index] = { ...event, updatedAt: new Date().toISOString() };
        this.save();
      }
      setTimeout(() => resolve(this.events[index]), 300);
    });
  }

  async deleteEvent(id: string): Promise<void> {
    return new Promise((resolve) => {
      this.events = this.events.filter(e => e.id !== id);
      this.save();
      setTimeout(resolve, 300);
    });
  }

  async bulkAddEvents(events: Omit<EventData, 'id' | 'updatedAt'>[]): Promise<void> {
      return new Promise((resolve) => {
          const newEvents = events.map(e => ({
              ...e,
              id: uuidv4(),
              updatedAt: new Date().toISOString()
          }));
          this.events = [...this.events, ...newEvents];
          this.save();
          setTimeout(resolve, 500);
      });
  }

  // Capacity Methods
  async getCapacity(date: string): Promise<CapacityData> {
    return new Promise((resolve) => {
      setTimeout(() => {
        const cap = this.capacity.find(c => c.date === date);
        const defaultCap = this.capacity.find(c => c.date === 'default') || { date: 'default', max: 300, staff: 50, updatedAt: '' };
        resolve(cap || { ...defaultCap, date }); // Return default if not set for specific date
      }, 200);
    });
  }

  async setCapacity(data: CapacityData): Promise<void> {
    return new Promise((resolve) => {
      const index = this.capacity.findIndex(c => c.date === data.date);
      if (index !== -1) {
        this.capacity[index] = { ...data, updatedAt: new Date().toISOString() };
      } else {
        this.capacity.push({ ...data, updatedAt: new Date().toISOString() });
      }
      this.save();
      setTimeout(resolve, 300);
    });
  }
}

export const dataService = new DataService();