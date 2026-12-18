import React, { useEffect, useState } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'http://localhost:8080';

function getTaskTitle(task) {
  return task.title ?? task.text ?? '';
}

function getTaskCompleted(task) {
  return Boolean(task.completed ?? task.is_done ?? false);
}

function getErrorText(error) {
  const msg = error.response?.data?.detail;
  if (typeof msg === 'string') return msg;
  if (Array.isArray(msg)) return msg.map((item) => item?.msg ?? item).join(', ');
  return 'Ошибка запроса';
}

function App() {
  const [taskTitle, setTaskTitle] = useState('');
  const [isCompleted, setIsCompleted] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editingTaskOriginal, setEditingTaskOriginal] = useState(null);
  const [taskStatusMessage, setTaskStatusMessage] = useState('');

  const completedCount = tasks.filter((task) => getTaskCompleted(task)).length;
  const pendingCount = tasks.length - completedCount;

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/tasks`);
      setTasks(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setTaskStatusMessage('Ошибка при загрузке задач');
    }
  };

  const resetTaskForm = () => {
    setTaskTitle('');
    setIsCompleted(false);
    setEditingTaskId(null);
    setEditingTaskOriginal(null);
  };

  const handleTaskSubmit = async () => {
    const title = taskTitle.trim();
    if (!title) return;

    try {
      if (editingTaskId) {
        const patchData = {};

        if (!editingTaskOriginal || title !== editingTaskOriginal.title) {
          patchData.title = title;
        }
        if (!editingTaskOriginal || isCompleted !== editingTaskOriginal.completed) {
          patchData.completed = isCompleted;
        }

        if (Object.keys(patchData).length === 0) {
          setTaskStatusMessage('Изменений нет');
          return;
        }

        await axios.patch(`${API_BASE_URL}/tasks/${editingTaskId}`, patchData);
        setTaskStatusMessage('Задача обновлена');
      } else {
        await axios.post(`${API_BASE_URL}/tasks`, { title });
        setTaskStatusMessage('Задача создана');
      }

      resetTaskForm();
      fetchTasks();
    } catch (error) {
      console.error('Error submitting task:', error);
      setTaskStatusMessage(`Ошибка: ${getErrorText(error)}`);
    }
  };

  const handleTaskEdit = (task) => {
    const originalTitle = getTaskTitle(task);
    const originalCompleted = getTaskCompleted(task);

    setTaskTitle(originalTitle);
    setIsCompleted(originalCompleted);
    setEditingTaskId(task.id);
    setEditingTaskOriginal({
      title: originalTitle,
      completed: originalCompleted,
    });
    setTaskStatusMessage('');
  };

  const handleToggleCompleted = async (task) => {
    try {
      await axios.patch(`${API_BASE_URL}/tasks/${task.id}`, {
        completed: !getTaskCompleted(task),
      });
      fetchTasks();
    } catch (error) {
      console.error('Error toggling task status:', error);
      setTaskStatusMessage(`Ошибка: ${getErrorText(error)}`);
    }
  };

  const handleTaskDelete = async (id) => {
    try {
      await axios.delete(`${API_BASE_URL}/tasks/${id}`);
      if (editingTaskId === id) {
        resetTaskForm();
      }
      fetchTasks();
    } catch (error) {
      console.error('Error deleting task:', error);
      setTaskStatusMessage(`Ошибка: ${getErrorText(error)}`);
    }
  };

  return (
    <div className="app-shell">
      <main className="App">
        <header className="hero">
          <div className="hero-head">
            <h1>Мои задачи</h1>
          </div>
        </header>

        <section className="panel editor-panel">
          <div className="input-row">
            <input
              type="text"
              value={taskTitle}
              onChange={(event) => setTaskTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleTaskSubmit();
                }
              }}
              placeholder="Введите задачу"
            />
            <button className="btn btn-primary" onClick={handleTaskSubmit} type="button">
              {editingTaskId ? 'Сохранить' : 'Добавить'}
            </button>
          </div>

          {editingTaskId && (
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={isCompleted}
                onChange={(event) => setIsCompleted(event.target.checked)}
              />
              Отметить как выполненную при сохранении
            </label>
          )}

          <div className="action-row">
            <button className="btn" onClick={resetTaskForm} type="button">
              {editingTaskId ? 'Отменить редактирование' : 'Очистить поле'}
            </button>
          </div>

          {taskStatusMessage && <div className="status-message">{taskStatusMessage}</div>}
        </section>

        <section className="panel tasks-panel">
          <div className="tasks-header">
            <h2>Список задач</h2>
            	<select className="sel">
								<option value='active'>Активные</option>
								<option value='noActive'>Готовые</option>
								<option value='priority'>Приоритетные</option>
	            </select>
          </div>

          <div className="stats">
            <span className="stat-pill">Всего: {tasks.length}</span>
            <span className="stat-pill">Активных: {pendingCount}</span>
            <span className="stat-pill">Готово: {completedCount}</span>
          </div>

          {tasks.length === 0 ? (
            <div className="empty-state">Пока пусто. Добавьте первую задачу выше.</div>
          ) : (
            <ul>
              {tasks.map((task, index) => (
                <li key={task.id} style={{ '--item-index': index }}>
                  <button
                    className={getTaskCompleted(task) ? 'toggle done' : 'toggle'}
                    onClick={() => handleToggleCompleted(task)}
                    aria-label="Переключить статус"
                    type="button"
                  >
                    {getTaskCompleted(task) ? '✓' : ''}
                  </button>

                  <div className="task-content">
                    <span className={getTaskCompleted(task) ? 'task-title done' : 'task-title'}>
                      {getTaskTitle(task)}
                    </span>
                    <span className="task-state">{getTaskCompleted(task) ? 'Выполнена' : 'В работе'}</span>
                  </div>

                  <div className="task-actions">
                    <button className="btn" onClick={() => handleTaskEdit(task)} type="button">
                      Изменить
                    </button>
                    <button className="btn btn-danger" onClick={() => handleTaskDelete(task.id)} type="button">
                      Удалить
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
