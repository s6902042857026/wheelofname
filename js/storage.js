/**
 * Storage & State Manager
 * Handles LocalStorage persistence for classrooms, student rosters, settings, and spin history.
 */

const STORAGE_KEYS = {
  CLASSES: 'won_classroom_lists_v1',
  ACTIVE_CLASS: 'won_active_class_v1',
  SETTINGS: 'won_settings_v1',
  HISTORY: 'won_spin_history_v1'
};

// Default sample student roster for Thai classroom demonstration
const DEFAULT_STUDENTS_LIST = [
  'ด.ช. กิตติศักดิ์ ชูใจ',
  'ด.ญ. สุภาภรณ์ ใจดี',
  'ด.ช. ธนพล มั่นคง',
  'ด.ญ. ปรียาพร วงศ์สวัสดิ์',
  'ด.ช. นพดล รุ่งเรือง',
  'ด.ญ. กัญญารัตน์ แสนสุข',
  'ด.ช. พิชญุตม์ บุญมี',
  'ด.ญ. ชนิกานต์ สดใส',
  'ด.ช. ปัณณธร พัฒนากุล',
  'ด.ญ. พิมพ์มาดา เจริญสุข',
  'ด.ช. ภูริช ชัยชนะ',
  'ด.ญ. ณัฐณิชา แก้วตา',
  'ด.ช. วรภพ ธนสาร',
  'ด.ญ. ศศิธร บุษบา',
  'ด.ช. ภัทรดนัย เก่งกาจ',
  'ด.ญ. อริสา มีสุข'
];

const DEFAULT_SETTINGS = {
  spinDuration: 6,
  colorPalette: 'vibrantPurple',
  volume: 0.8,
  isMuted: false,
  autoRemove: false
};

class StorageManager {
  constructor() {
    this.classes = this.loadClasses();
    this.activeClassId = this.loadActiveClass();
    this.settings = this.loadSettings();
    this.history = this.loadHistory();
  }

  loadClasses() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.CLASSES);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.warn('Failed to parse classes from localStorage:', e);
    }
    // Default initial classes
    return {
      'class_1': {
        name: 'ตัวอย่างห้องเรียน (ม.1/1)',
        students: [...DEFAULT_STUDENTS_LIST]
      },
      'class_numbers': {
        name: 'เลขที่นักเรียน (1-30)',
        students: Array.from({ length: 30 }, (_, i) => `เลขที่ ${i + 1}`)
      }
    };
  }

  saveClasses() {
    try {
      localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(this.classes));
    } catch (e) {
      console.error('Failed to save classes:', e);
    }
  }

  loadActiveClass() {
    const saved = localStorage.getItem(STORAGE_KEYS.ACTIVE_CLASS);
    if (saved && this.classes[saved]) {
      return saved;
    }
    return Object.keys(this.classes)[0] || 'class_1';
  }

  setActiveClass(id) {
    if (this.classes[id]) {
      this.activeClassId = id;
      localStorage.setItem(STORAGE_KEYS.ACTIVE_CLASS, id);
    }
  }

  getCurrentStudents() {
    const current = this.classes[this.activeClassId];
    return current ? [...current.students] : [];
  }

  updateCurrentStudents(studentList) {
    if (this.classes[this.activeClassId]) {
      this.classes[this.activeClassId].students = studentList.filter(name => name.trim().length > 0);
      this.saveClasses();
    }
  }

  addClass(name, students = []) {
    const id = 'class_' + Date.now();
    this.classes[id] = {
      name: name.trim() || 'ห้องเรียนใหม่',
      students: students.length > 0 ? students : [...DEFAULT_STUDENTS_LIST]
    };
    this.saveClasses();
    this.setActiveClass(id);
    return id;
  }

  deleteClass(id) {
    const keys = Object.keys(this.classes);
    if (keys.length <= 1) {
      alert('ไม่สามารถลบห้องเรียนสุดท้ายได้ครับ');
      return false;
    }
    delete this.classes[id];
    this.saveClasses();
    const remainingKeys = Object.keys(this.classes);
    this.setActiveClass(remainingKeys[0]);
    return true;
  }

  loadSettings() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (data) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(data) };
      }
    } catch (e) {
      console.warn('Failed to load settings:', e);
    }
    return { ...DEFAULT_SETTINGS };
  }

  saveSettings(newSettings) {
    this.settings = { ...this.settings, ...newSettings };
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(this.settings));
    } catch (e) {
      console.error('Failed to save settings:', e);
    }
  }

  loadHistory() {
    try {
      const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.warn('Failed to load history:', e);
    }
    return [];
  }

  addHistory(winnerName) {
    const record = {
      name: winnerName,
      timestamp: new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
      date: new Date().toLocaleDateString('th-TH')
    };
    this.history.unshift(record);
    // Keep max 100 entries
    if (this.history.length > 100) {
      this.history.pop();
    }
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(this.history));
    } catch (e) {
      console.error('Failed to save history:', e);
    }
  }

  clearHistory() {
    this.history = [];
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
  }
}

// Global instance
window.storageManager = new StorageManager();
