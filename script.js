document.addEventListener('DOMContentLoaded', () => {
  let tasks = [];
  let filterStatus = 'all';

  const loadTasks = () => {
    const storedTasks = localStorage.getItem('tasks');
    if (storedTasks) {
      tasks = JSON.parse(storedTasks);
      updateTasksList();
      updateStats();
    }
  };

  const saveTasks = () => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  };

  const addTask = () => {
    const taskInput = document.getElementById('task-input');
    const priorityInput = document.getElementById('priority-input'); // Use hidden input
    const text = taskInput.value.trim();
    const priority = priorityInput.value;

    if (text) {
      tasks.unshift({ text, completed: false, priority });
      taskInput.value = '';
      updateTasksList();
      updateStats();
      saveTasks();
    }
  };

  // ... (rest of functions remain same until event listeners)

  // Custom Dropdown Logic
  const dropdown = document.getElementById('priority-dropdown');
  const selectedOption = dropdown.querySelector('.selected-option');
  const optionsList = dropdown.querySelector('.options');
  const priorityInput = document.getElementById('priority-input');

  selectedOption.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('open');
  });

  optionsList.querySelectorAll('li').forEach((option) => {
    option.addEventListener('click', (e) => {
      e.stopPropagation();
      const value = option.getAttribute('data-value');
      const html = option.innerHTML;

      // Update display
      selectedOption.innerHTML = html;

      // Update value
      priorityInput.value = value;

      // Close dropdown
      dropdown.classList.remove('open');
    });
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target)) {
      dropdown.classList.remove('open');
    }
  });

  document.getElementById('newTask').addEventListener('click', function (e) {
    e.preventDefault();
    addTask();
  });

  const toggleTaskComplete = (index) => {
    tasks[index].completed = !tasks[index].completed;
    saveTasks();
    updateStats();

    // OPTIMIZATION: Don't re-render the whole list.
    // Just find the element and update its visuals.
    // This forces tasks to stay in the list even if they don't match the filter anymore
    // until the user manually invokes a re-render (by switching filters or adding/deleting).
    // This prevents the "refresh" (disappearing) behavior.

    const taskItem = document.querySelector(`li[data-index="${index}"]`);
    if (taskItem) {
      const checkbox = taskItem.querySelector('.checkbox');
      const taskContent = taskItem.querySelector('.taskItem');

      // Update checkbox state
      checkbox.checked = tasks[index].completed;

      // Update class for strikethrough
      if (tasks[index].completed) {
        taskContent.classList.add('completed');
      } else {
        taskContent.classList.remove('completed');
      }
    } else {
      // Fallback if element not found (shouldn't happen)
      updateTasksList();
    }
  };

  const deleteTask = (index) => {
    tasks.splice(index, 1);
    updateTasksList(); // Re-render needed
    updateStats();
    saveTasks();
  };

  const editTask = (index) => {
    const taskInput = document.getElementById('task-input');
    taskInput.value = tasks[index].text;
    tasks.splice(index, 1);
    updateTasksList(); // Re-render needed
    updateStats();
    saveTasks();
    taskInput.focus();
  };

  const updateStats = () => {
    const completedTasks = tasks.filter((task) => task.completed).length;
    const totalTasks = tasks.length;
    const progress = totalTasks === 0 ? 0 : (completedTasks / totalTasks) * 100;

    document.getElementById('numbers').innerText = `${completedTasks} / ${totalTasks}`;
    document.getElementById('progress').style.width = `${progress}%`;

    if (completedTasks === totalTasks && totalTasks > 0) {
      confetti();
    }
  };

  // Reordering Functions
  /* Drag and Drop Logic */
  const initDragAndDrop = () => {
    const tasksList = document.getElementById('task-list');

    tasksList.addEventListener('dragover', (e) => {
      e.preventDefault();
      const afterElement = getDragAfterElement(tasksList, e.clientY);
      const draggable = document.querySelector('.dragging');
      if (afterElement == null) {
        tasksList.appendChild(draggable);
      } else {
        tasksList.insertBefore(draggable, afterElement);
      }
    });
  };

  const getDragAfterElement = (container, y) => {
    const draggableElements = [...container.querySelectorAll('li.draggable:not(.dragging)')];

    return draggableElements.reduce(
      (closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
          return { offset: offset, element: child };
        } else {
          return closest;
        }
      },
      { offset: Number.NEGATIVE_INFINITY }
    ).element;
  };

  const updateOrderFromDOM = () => {
    if (filterStatus !== 'all') return;

    const newTasks = [];
    const listItems = document.querySelectorAll('#task-list li');

    listItems.forEach((li) => {
      const index = li.getAttribute('data-index');
      if (index !== null) {
        newTasks.push(tasks[index]);
      }
    });

    tasks = newTasks; // Update state
    saveTasks();
    updateTasksList();
  };

  const updateTasksList = () => {
    const tasksList = document.getElementById('task-list');
    tasksList.innerHTML = '';

    const filteredTasks = tasks
      .map((task, index) => ({ ...task, originalIndex: index }))
      .filter((task) => {
        if (filterStatus === 'all') return true;
        if (filterStatus === 'completed') return task.completed;
        if (filterStatus === 'pending') return !task.completed;
      });

    const isDraggable = filterStatus === 'all';

    filteredTasks.forEach((task, i) => {
      const li = document.createElement('li');
      li.setAttribute('data-index', task.originalIndex);

      if (isDraggable) {
        li.setAttribute('draggable', 'true');
        li.classList.add('draggable');

        li.addEventListener('dragstart', () => {
          li.classList.add('dragging');
        });

        li.addEventListener('dragend', () => {
          li.classList.remove('dragging');
          updateOrderFromDOM();
        });
      }

      li.innerHTML = `
        <div class="taskItem ${task.completed ? 'completed' : ''}">
          <div class="task">
            <div class="priority-indicator priority-${task.priority || 'low'}"></div>
            <input type="checkbox" class="checkbox" ${task.completed ? 'checked' : ''} />
            <p>${task.text}</p>
          </div>
          <div class="icons">
            <span class="edit">✏️</span>
            <span class="delete">🗑️</span>
          </div>
        </div>
      `;

      li.querySelector('.task').addEventListener('click', () =>
        toggleTaskComplete(task.originalIndex)
      );

      li.querySelector('.checkbox').addEventListener('click', (e) => {
        e.stopPropagation();
        toggleTaskComplete(task.originalIndex);
      });

      li.querySelector('.edit').addEventListener('click', (e) => {
        e.stopPropagation();
        editTask(task.originalIndex);
      });
      li.querySelector('.delete').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteTask(task.originalIndex);
      });

      tasksList.appendChild(li);
    });
  };

  initDragAndDrop();

  // Filter Buttons Logic
  document.querySelectorAll('.filter-btn').forEach((btn) => {
    if (btn.id === 'export-btn') return; // Skip export button

    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach((b) => {
        if (b.id !== 'export-btn') b.classList.remove('active');
      });
      btn.classList.add('active');
      filterStatus = btn.getAttribute('data-filter');
      updateTasksList();
    });
  });

  const exportTasks = () => {
    const filteredTasks = tasks.filter((task) => {
      if (filterStatus === 'all') return true;
      if (filterStatus === 'completed') return task.completed;
      if (filterStatus === 'pending') return !task.completed;
    });

    const csvContent = [
      ['Task', 'Priority', 'Status'],
      ...filteredTasks.map((task) => [
        `"${task.text.replace(/"/g, '""')}"`, // Escape quotes
        task.priority || 'low',
        task.completed ? 'Completed' : 'Pending',
      ]),
    ]
      .map((e) => e.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `todo_list_${filterStatus}_${new Date().toISOString().slice(0, 10)}.csv`
    );
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  document.getElementById('export-btn').addEventListener('click', exportTasks);

  const confetti = () => {
    // Placeholder
  };

  loadTasks();
});
