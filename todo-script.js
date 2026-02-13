// ==================== STATE MANAGEMENT ====================
let tasks = [];
let currentFilter = 'all';

// ==================== DOM ELEMENTS ====================
const taskInput = document.getElementById('taskInput');
const addTaskBtn = document.getElementById('addTaskBtn');
const tasksList = document.getElementById('tasksList');
const emptyState = document.getElementById('emptyState');
const progressSection = document.getElementById('progressSection');

// Stats
const totalTasksEl = document.getElementById('totalTasks');
const completedTasksEl = document.getElementById('completedTasks');
const allCountEl = document.getElementById('allCount');
const activeCountEl = document.getElementById('activeCount');
const completedCountEl = document.getElementById('completedCount');

// Progress
const progressBar = document.getElementById('progressBar');
const progressPercentage = document.getElementById('progressPercentage');
const progressText = document.getElementById('progressText');

// Filter tabs
const filterTabs = document.querySelectorAll('.filter-tab');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');

// ==================== INITIALIZATION ====================
function init() {
    loadTasksFromStorage();
    renderTasks();
    updateStats();
    updateProgress();
    attachEventListeners();
    console.log('✨ TaskFlow initialized successfully!');
}

// ==================== EVENT LISTENERS ====================
function attachEventListeners() {
    // Add task button
    addTaskBtn.addEventListener('click', handleAddTask);
    
    // Enter key on input
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleAddTask();
        }
    });
    
    // Filter tabs
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const filter = tab.dataset.filter;
            setFilter(filter);
        });
    });
    
    // Clear completed button
    clearCompletedBtn.addEventListener('click', handleClearCompleted);
}

// ==================== TASK OPERATIONS ====================

// Add Task
function handleAddTask() {
    const taskText = taskInput.value.trim();
    
    if (taskText === '') {
        // Shake animation for empty input
        taskInput.style.animation = 'shake 0.4s';
        setTimeout(() => {
            taskInput.style.animation = '';
        }, 400);
        return;
    }
    
    const task = {
        id: Date.now(),
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString(),
    };
    
    tasks.unshift(task); // Add to beginning
    taskInput.value = '';
    
    saveTasksToStorage();
    renderTasks();
    updateStats();
    updateProgress();
    
    // Success feedback
    taskInput.style.borderColor = 'var(--color-success)';
    setTimeout(() => {
        taskInput.style.borderColor = '';
    }, 500);
}

// Toggle Task Completion
function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasksToStorage();
        renderTasks();
        updateStats();
        updateProgress();
    }
}

// Delete Task
function deleteTask(id) {
    const taskElement = document.querySelector(`[data-id="${id}"]`);
    
    // Add removing animation
    if (taskElement) {
        taskElement.classList.add('removing');
        setTimeout(() => {
            tasks = tasks.filter(t => t.id !== id);
            saveTasksToStorage();
            renderTasks();
            updateStats();
            updateProgress();
        }, 400);
    }
}

// Clear Completed Tasks
function handleClearCompleted() {
    const completedTasks = tasks.filter(t => t.completed);
    
    if (completedTasks.length === 0) {
        return;
    }
    
    // Animate each completed task out
    completedTasks.forEach(task => {
        const taskElement = document.querySelector(`[data-id="${task.id}"]`);
        if (taskElement) {
            taskElement.classList.add('removing');
        }
    });
    
    setTimeout(() => {
        tasks = tasks.filter(t => !t.completed);
        saveTasksToStorage();
        renderTasks();
        updateStats();
        updateProgress();
    }, 400);
}

// ==================== FILTERING ====================
function setFilter(filter) {
    currentFilter = filter;
    
    // Update active tab
    filterTabs.forEach(tab => {
        tab.classList.remove('active');
        if (tab.dataset.filter === filter) {
            tab.classList.add('active');
        }
    });
    
    renderTasks();
}

function getFilteredTasks() {
    switch (currentFilter) {
        case 'active':
            return tasks.filter(t => !t.completed);
        case 'completed':
            return tasks.filter(t => t.completed);
        default:
            return tasks;
    }
}

// ==================== RENDERING ====================
function renderTasks() {
    const filteredTasks = getFilteredTasks();
    
    // Show/hide empty state
    if (tasks.length === 0) {
        emptyState.classList.remove('hidden');
        tasksList.innerHTML = '';
        return;
    } else {
        emptyState.classList.add('hidden');
    }
    
    // Show message if no tasks in current filter
    if (filteredTasks.length === 0 && tasks.length > 0) {
        tasksList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">
                    <svg width="60" height="60" viewBox="0 0 60 60" fill="none">
                        <circle cx="30" cy="30" r="28" stroke="currentColor" stroke-width="2" opacity="0.3"/>
                        <path d="M20 30h20M30 20v20" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity="0.5"/>
                    </svg>
                </div>
                <h3 class="empty-title">No ${currentFilter} tasks</h3>
                <p class="empty-text">Switch filters to see your other tasks.</p>
            </div>
        `;
        return;
    }
    
    // Render tasks
    tasksList.innerHTML = filteredTasks.map(task => createTaskElement(task)).join('');
    
    // Add event listeners to newly created elements
    filteredTasks.forEach(task => {
        const taskElement = document.querySelector(`[data-id="${task.id}"]`);
        const checkbox = taskElement.querySelector('.task-checkbox');
        const deleteBtn = taskElement.querySelector('.delete-btn');
        
        checkbox.addEventListener('change', () => toggleTask(task.id));
        deleteBtn.addEventListener('click', () => deleteTask(task.id));
    });
}

function createTaskElement(task) {
    const date = new Date(task.createdAt);
    const timeString = formatTime(date);
    
    return `
        <li class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
            <input 
                type="checkbox" 
                class="task-checkbox" 
                ${task.completed ? 'checked' : ''}
                aria-label="Mark task as complete"
            >
            <span class="task-text">${escapeHtml(task.text)}</span>
            <span class="task-time">${timeString}</span>
            <button class="delete-btn" aria-label="Delete task">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path d="M12 4L4 12M4 4L12 12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
            </button>
        </li>
    `;
}

// ==================== STATS & PROGRESS ====================
function updateStats() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const active = total - completed;
    
    // Update header stats
    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    
    // Update filter counts
    allCountEl.textContent = total;
    activeCountEl.textContent = active;
    completedCountEl.textContent = completed;
    
    // Animate counts
    animateCount(totalTasksEl);
    animateCount(completedTasksEl);
}

function updateProgress() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    
    if (total === 0) {
        progressSection.classList.add('hidden');
        return;
    }
    
    progressSection.classList.remove('hidden');
    
    const percentage = Math.round((completed / total) * 100);
    progressBar.style.width = `${percentage}%`;
    progressPercentage.textContent = `${percentage}%`;
    
    // Update motivational text
    let message = '';
    if (percentage === 0) {
        message = "Let's get started! 🚀";
    } else if (percentage < 25) {
        message = "Great start! Keep going! 💪";
    } else if (percentage < 50) {
        message = "You're making progress! 🎯";
    } else if (percentage < 75) {
        message = "More than halfway there! 🌟";
    } else if (percentage < 100) {
        message = "Almost done! You got this! 🔥";
    } else {
        message = "Amazing work! All tasks completed! 🎉";
    }
    
    progressText.textContent = message;
}

// ==================== STORAGE ====================
function saveTasksToStorage() {
    try {
        localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
    } catch (error) {
        console.error('Error saving tasks to storage:', error);
    }
}

function loadTasksFromStorage() {
    try {
        const storedTasks = localStorage.getItem('taskflow_tasks');
        if (storedTasks) {
            tasks = JSON.parse(storedTasks);
        }
    } catch (error) {
        console.error('Error loading tasks from storage:', error);
        tasks = [];
    }
}

// ==================== UTILITY FUNCTIONS ====================
function formatTime(date) {
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function animateCount(element) {
    element.style.transform = 'scale(1.2)';
    setTimeout(() => {
        element.style.transform = 'scale(1)';
    }, 200);
}

// Add shake animation to CSS if input is empty
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-10px); }
        75% { transform: translateX(10px); }
    }
`;
document.head.appendChild(style);

// ==================== KEYBOARD SHORTCUTS ====================
document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + K to focus input
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        taskInput.focus();
    }
});

// ==================== START APP ====================
init();

// Welcome message
console.log(`
╔═══════════════════════════════════╗
║                                   ║
║     Welcome to TaskFlow! 🚀       ║
║                                   ║
║  Keyboard Shortcuts:              ║
║  • Enter: Add task                ║
║  • Ctrl/Cmd + K: Focus input      ║
║                                   ║
╚═══════════════════════════════════╝
`);
