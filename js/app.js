/**
 * Main Application Logic
 * Integrates UI components, event handlers, keyboard shortcuts, and animations.
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Initialize Core Engines
  const storage = window.storageManager;
  const sound = window.soundEngine;
  const confetti = window.confettiEngine;
  const wheel = new window.WheelEngine('wheelCanvas', 'wheelPointer');

  // 2. DOM Elements
  const studentNamesInput = document.getElementById('studentNamesInput');
  const studentCountBadge = document.getElementById('studentCountBadge');
  const historyCountBadge = document.getElementById('historyCountBadge');
  const spinCenterBtn = document.getElementById('spinCenterBtn');
  const quickSpinBtn = document.getElementById('quickSpinBtn');
  const classSelect = document.getElementById('classSelect');
  const newClassBtn = document.getElementById('newClassBtn');
  const deleteClassBtn = document.getElementById('deleteClassBtn');

  // Toolbar & Helpers
  const shuffleBtn = document.getElementById('shuffleBtn');
  const sortBtn = document.getElementById('sortBtn');
  const quickNumberedBtn = document.getElementById('quickNumberedBtn');
  const clearNamesBtn = document.getElementById('clearNamesBtn');
  const importFileBtn = document.getElementById('importFileBtn');
  const fileInput = document.getElementById('fileInput');
  const exportFileBtn = document.getElementById('exportFileBtn');

  // Header controls
  const soundToggleBtn = document.getElementById('soundToggleBtn');
  const soundIcon = document.getElementById('soundIcon');
  const historyBtn = document.getElementById('historyBtn');
  const settingsBtn = document.getElementById('settingsBtn');
  const fullscreenBtn = document.getElementById('fullscreenBtn');

  // Winner Modal
  const winnerModal = document.getElementById('winnerModal');
  const winnerNameDisplay = document.getElementById('winnerNameDisplay');
  const removeWinnerBtn = document.getElementById('removeWinnerBtn');
  const keepWinnerBtn = document.getElementById('keepWinnerBtn');
  const spinAgainDirectBtn = document.getElementById('spinAgainDirectBtn');

  // History Modal
  const historyModal = document.getElementById('historyModal');
  const closeHistoryModal = document.getElementById('closeHistoryModal');
  const historyList = document.getElementById('historyList');
  const historyEmptyMsg = document.getElementById('historyEmptyMsg');
  const copyHistoryBtn = document.getElementById('copyHistoryBtn');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');

  // Settings Modal
  const settingsModal = document.getElementById('settingsModal');
  const closeSettingsModal = document.getElementById('closeSettingsModal');
  const spinDurationInput = document.getElementById('spinDurationInput');
  const spinDurationValue = document.getElementById('spinDurationValue');
  const colorPaletteSelect = document.getElementById('colorPaletteSelect');
  const volumeSlider = document.getElementById('volumeSlider');
  const volumeValue = document.getElementById('volumeValue');
  const autoRemoveToggle = document.getElementById('autoRemoveToggle');
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');

  // New Class Modal
  const newClassModal = document.getElementById('newClassModal');
  const closeNewClassModal = document.getElementById('closeNewClassModal');
  const newClassNameInput = document.getElementById('newClassNameInput');
  const confirmCreateClassBtn = document.getElementById('confirmCreateClassBtn');
  const cancelCreateClassBtn = document.getElementById('cancelCreateClassBtn');

  let currentWinner = null;

  // ==========================================================================
  // State Initialization
  // ==========================================================================
  function initApp() {
    // Apply Settings
    applySettingsToUI();

    // Populate Classrooms Dropdown
    renderClassOptions();

    // Load active class students
    loadCurrentClassStudents();

    // Update History Badge
    updateHistoryUI();
  }

  function applySettingsToUI() {
    const s = storage.settings;
    spinDurationInput.value = s.spinDuration;
    spinDurationValue.textContent = `${s.spinDuration} วินาที`;

    colorPaletteSelect.value = s.colorPalette;
    wheel.setPalette(s.colorPalette);

    volumeSlider.value = Math.round(s.volume * 100);
    volumeValue.textContent = `${Math.round(s.volume * 100)}%`;
    sound.setVolume(s.volume);

    autoRemoveToggle.checked = !!s.autoRemove;

    sound.setMuted(!!s.isMuted);
    updateSoundButtonUI();
  }

  function updateSoundButtonUI() {
    if (storage.settings.isMuted) {
      soundIcon.textContent = '🔇';
      soundToggleBtn.title = 'เปิดเสียง';
    } else {
      soundIcon.textContent = '🔊';
      soundToggleBtn.title = 'ปิดเสียง';
    }
  }

  // ==========================================================================
  // Class & Student List Management
  // ==========================================================================
  function renderClassOptions() {
    classSelect.innerHTML = '';
    const classes = storage.classes;
    Object.keys(classes).forEach(id => {
      const opt = document.createElement('option');
      opt.value = id;
      opt.textContent = classes[id].name;
      if (id === storage.activeClassId) {
        opt.selected = true;
      }
      classSelect.appendChild(opt);
    });
  }

  function loadCurrentClassStudents() {
    const students = storage.getCurrentStudents();
    studentNamesInput.value = students.join('\n');
    updateWheelFromInput();
  }

  function updateWheelFromInput() {
    const raw = studentNamesInput.value;
    const names = raw.split('\n').map(n => n.trim()).filter(n => n.length > 0);

    studentCountBadge.textContent = names.length;
    storage.updateCurrentStudents(names);
    wheel.setItems(names);

    const hasStudents = names.length > 0;
    spinCenterBtn.disabled = !hasStudents;
    quickSpinBtn.disabled = !hasStudents;
  }

  // ==========================================================================
  // Spin Actions & Celebration
  // ==========================================================================
  function startSpin() {
    if (wheel.isSpinning) return;

    const names = storage.getCurrentStudents();
    if (names.length === 0) {
      alert('กรุณาเพิ่มรายชื่อนักเรียนก่อนหมุนวงล้อครับ');
      studentNamesInput.focus();
      return;
    }

    // Close any open modals
    closeAllModals();

    // Disable buttons
    spinCenterBtn.disabled = true;
    quickSpinBtn.disabled = true;

    const duration = parseInt(storage.settings.spinDuration, 10) || 6;

    wheel.spin(duration, (winner) => {
      onSpinComplete(winner);
    });
  }

  function onSpinComplete(winner) {
    currentWinner = winner;
    spinCenterBtn.disabled = false;
    quickSpinBtn.disabled = false;

    if (!winner) return;

    // Record History
    storage.addHistory(winner);
    updateHistoryUI();

    // Trigger Audio & Confetti
    sound.playWinnerFanfare();
    confetti.startCelebration(5000);

    // If auto remove is enabled
    if (storage.settings.autoRemove) {
      removeStudentByName(winner);
    }

    // Show Celebration Modal
    winnerNameDisplay.textContent = winner;
    winnerModal.classList.remove('hidden');
  }

  function removeStudentByName(nameToRemove) {
    if (!nameToRemove) return;
    const lines = studentNamesInput.value.split('\n');
    let removed = false;
    const newLines = [];

    for (const line of lines) {
      if (!removed && line.trim() === nameToRemove.trim()) {
        removed = true; // Remove only first match
      } else {
        newLines.push(line);
      }
    }

    studentNamesInput.value = newLines.join('\n');
    updateWheelFromInput();
  }

  // ==========================================================================
  // Modal Helpers
  // ==========================================================================
  function closeAllModals() {
    winnerModal.classList.add('hidden');
    historyModal.classList.add('hidden');
    settingsModal.classList.add('hidden');
    newClassModal.classList.add('hidden');
  }

  function updateHistoryUI() {
    const list = storage.history;
    historyCountBadge.textContent = list.length;

    if (list.length === 0) {
      historyEmptyMsg.style.display = 'block';
      historyList.innerHTML = '';
    } else {
      historyEmptyMsg.style.display = 'none';
      historyList.innerHTML = list.map(item => `
        <li>
          <strong>${escapeHtml(item.name)}</strong>
          <span style="font-size: 0.85rem; color: #8e7ea8; margin-left: 8px;">(${item.timestamp})</span>
        </li>
      `).join('');
    }
  }

  function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // ==========================================================================
  // Event Listeners
  // ==========================================================================

  // Textarea changes
  studentNamesInput.addEventListener('input', () => {
    updateWheelFromInput();
  });

  // Center button & Giant spin button
  spinCenterBtn.addEventListener('click', startSpin);
  quickSpinBtn.addEventListener('click', startSpin);

  // Wheel canvas click
  document.getElementById('wheelCanvas').addEventListener('click', () => {
    if (!wheel.isSpinning) {
      startSpin();
    }
  });

  // Keyboard Shortcuts: Space or Enter to Spin
  window.addEventListener('keydown', (e) => {
    // Avoid triggering when user is typing inside textarea or input
    const isTyping = ['TEXTAREA', 'INPUT', 'SELECT'].includes(document.activeElement.tagName);
    if (!isTyping) {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        startSpin();
      }
      if (e.key === 'f' || e.key === 'F') {
        toggleFullscreen();
      }
      if (e.key === 'Escape') {
        closeAllModals();
      }
    }
  });

  // Winner Modal Actions
  removeWinnerBtn.addEventListener('click', () => {
    removeStudentByName(currentWinner);
    winnerModal.classList.add('hidden');
  });

  keepWinnerBtn.addEventListener('click', () => {
    winnerModal.classList.add('hidden');
  });

  spinAgainDirectBtn.addEventListener('click', () => {
    winnerModal.classList.add('hidden');
    setTimeout(() => {
      startSpin();
    }, 200);
  });

  // Class Selection
  classSelect.addEventListener('change', (e) => {
    storage.setActiveClass(e.target.value);
    loadCurrentClassStudents();
  });

  newClassBtn.addEventListener('click', () => {
    newClassNameInput.value = '';
    newClassModal.classList.remove('hidden');
    newClassNameInput.focus();
  });

  closeNewClassModal.addEventListener('click', () => newClassModal.classList.add('hidden'));
  cancelCreateClassBtn.addEventListener('click', () => newClassModal.classList.add('hidden'));

  confirmCreateClassBtn.addEventListener('click', () => {
    const name = newClassNameInput.value.trim();
    if (name) {
      storage.addClass(name, []);
      renderClassOptions();
      loadCurrentClassStudents();
      newClassModal.classList.add('hidden');
    }
  });

  deleteClassBtn.addEventListener('click', () => {
    const currentClassName = storage.classes[storage.activeClassId]?.name || 'ห้องเรียนนี้';
    if (confirm(`คุณต้องการลบ "${currentClassName}" ใช่หรือไม่?`)) {
      if (storage.deleteClass(storage.activeClassId)) {
        renderClassOptions();
        loadCurrentClassStudents();
      }
    }
  });

  // Toolbar Tools
  shuffleBtn.addEventListener('click', () => {
    const lines = studentNamesInput.value.split('\n').filter(l => l.trim().length > 0);
    for (let i = lines.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [lines[i], lines[j]] = [lines[j], lines[i]];
    }
    studentNamesInput.value = lines.join('\n');
    updateWheelFromInput();
  });

  sortBtn.addEventListener('click', () => {
    const lines = studentNamesInput.value.split('\n').filter(l => l.trim().length > 0);
    lines.sort((a, b) => a.localeCompare(b, 'th'));
    studentNamesInput.value = lines.join('\n');
    updateWheelFromInput();
  });

  quickNumberedBtn.addEventListener('click', () => {
    const numbers = Array.from({ length: 30 }, (_, i) => `เลขที่ ${i + 1}`);
    studentNamesInput.value = numbers.join('\n');
    updateWheelFromInput();
  });

  clearNamesBtn.addEventListener('click', () => {
    if (confirm('คุณต้องการล้างรายชื่อทั้งหมดในห้องนี้ใช่หรือไม่?')) {
      studentNamesInput.value = '';
      updateWheelFromInput();
    }
  });

  // Import / Export
  importFileBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target.result;
      // Handle lines or comma separated
      const names = content.split(/[\r\n,]+/).map(n => n.trim()).filter(n => n.length > 0);
      studentNamesInput.value = names.join('\n');
      updateWheelFromInput();
      fileInput.value = '';
    };
    reader.readAsText(file, 'UTF-8');
  });

  exportFileBtn.addEventListener('click', () => {
    const text = studentNamesInput.value;
    const activeClassName = storage.classes[storage.activeClassId]?.name || 'students';
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeClassName}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  });

  // Sound Toggle
  soundToggleBtn.addEventListener('click', () => {
    const newMuted = !storage.settings.isMuted;
    storage.saveSettings({ isMuted: newMuted });
    sound.setMuted(newMuted);
    updateSoundButtonUI();
  });

  // History Modal
  historyBtn.addEventListener('click', () => {
    updateHistoryUI();
    historyModal.classList.remove('hidden');
  });
  closeHistoryModal.addEventListener('click', () => historyModal.classList.add('hidden'));

  copyHistoryBtn.addEventListener('click', () => {
    const text = storage.history.map((h, i) => `${i + 1}. ${h.name} (${h.timestamp})`).join('\n');
    if (!text) {
      alert('ไม่มีประวัติให้คัดลอก');
      return;
    }
    navigator.clipboard.writeText(text).then(() => {
      alert('คัดลอกรายชื่อประวัติเรียบร้อยแล้ว!');
    });
  });

  clearHistoryBtn.addEventListener('click', () => {
    if (confirm('ต้องการล้างประวัติการสุ่มทั้งหมดใช่หรือไม่?')) {
      storage.clearHistory();
      updateHistoryUI();
    }
  });

  // Settings Modal
  settingsBtn.addEventListener('click', () => {
    settingsModal.classList.remove('hidden');
  });
  closeSettingsModal.addEventListener('click', () => settingsModal.classList.add('hidden'));

  spinDurationInput.addEventListener('input', (e) => {
    spinDurationValue.textContent = `${e.target.value} วินาที`;
  });

  volumeSlider.addEventListener('input', (e) => {
    volumeValue.textContent = `${e.target.value}%`;
    const vol = parseFloat(e.target.value) / 100;
    sound.setVolume(vol);
  });

  colorPaletteSelect.addEventListener('change', (e) => {
    wheel.setPalette(e.target.value);
  });

  saveSettingsBtn.addEventListener('click', () => {
    const newSettings = {
      spinDuration: parseInt(spinDurationInput.value, 10),
      colorPalette: colorPaletteSelect.value,
      volume: parseFloat(volumeSlider.value) / 100,
      autoRemove: autoRemoveToggle.checked
    };
    storage.saveSettings(newSettings);
    wheel.setPalette(newSettings.colorPalette);
    sound.setVolume(newSettings.volume);
    settingsModal.classList.add('hidden');
  });

  // Fullscreen
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.warn('Error entering fullscreen:', err);
      });
      document.body.classList.add('fullscreen-mode');
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      document.body.classList.remove('fullscreen-mode');
    }
  }

  fullscreenBtn.addEventListener('click', toggleFullscreen);

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement) {
      document.body.classList.remove('fullscreen-mode');
    }
  });

  // Close modals on clicking backdrop
  [winnerModal, historyModal, settingsModal, newClassModal].forEach(modal => {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        modal.classList.add('hidden');
      }
    });
  });

  // Window resize handler for wheel canvas
  window.addEventListener('resize', () => {
    wheel.setupHighDpi();
    wheel.draw();
  });

  // Initialize
  initApp();
});
