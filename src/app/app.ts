
import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TaskService } from './services/task.service';
import { Task } from './models/task.model';

type SortOption = 'dueDate' | 'priority' | 'createdAt';

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App implements OnInit {

  private taskService = inject(TaskService);
  private cdr = inject(ChangeDetectorRef);

  tasks: Task[] = [];

  loading = true;
  saving = false;
  updating = false;

  showCreateForm = false;
  editingTaskId: number | null = null;

  errorMessage = '';
  successMessage = '';

  searchText = '';
  statusFilter = 'ALL';
  priorityFilter = 'ALL';
  currentPage = 'Dashboard';

  sortBy: SortOption = 'dueDate';

  selectedTask: Task | null = null;

  newTask: Task = this.emptyTask();

  ngOnInit(): void {
    this.loadTasks();
  }

  emptyTask(): Task {
    return {
      title: '',
      description: '',
      priority: 'MEDIUM',
      status: 'TODO',
      dueDate: ''
    };
  }

  loadTasks(): void {
    this.loading = true;
    this.errorMessage = '';

    this.taskService.getTasks().subscribe({
      next: (data) => {
        this.tasks = data;
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage = 'Unable to load tasks. Check your backend.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  // CREATE FORM

  openCreateForm(): void {
    this.resetForm();
    this.showCreateForm = true;
    this.errorMessage = '';
    this.successMessage = '';
  }

  // CREATE TASK

  createTask(): void {
    const title = this.newTask.title.trim();

    if (title.length < 2 || title.length > 100 || this.saving) {
      this.errorMessage = 'Title must contain between 2 and 100 characters.';
      return;
    }

    this.saving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const task: Task = {
      ...this.newTask,
      title,
      description: this.newTask.description?.trim(),
      dueDate: this.newTask.dueDate || undefined
    };

    this.taskService.createTask(task).subscribe({
      next: (createdTask) => {
        this.tasks = [createdTask, ...this.tasks];
        this.resetForm();
        this.successMessage = 'Task created successfully!';
        this.saving = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage =
          error.error?.message || 'Unable to create task.';
        this.saving = false;
        this.cdr.detectChanges();
      }
    });
  }

  // EDIT TASK

  startEdit(task: Task): void {
    if (task.id === undefined) {
      return;
    }

    this.selectedTask = null;
    this.editingTaskId = task.id;

    this.newTask = {
      ...task,
      dueDate: task.dueDate || ''
    };

    this.showCreateForm = true;
    this.errorMessage = '';
    this.successMessage = '';

    window.scrollTo({ top: 0, behavior: 'smooth' });
    this.cdr.detectChanges();
  }

  // UPDATE TASK

  updateTask(): void {
    const id = this.editingTaskId;
    const title = this.newTask.title.trim();

    if (id === null || this.updating) {
      return;
    }

    if (title.length < 2 || title.length > 100) {
      this.errorMessage = 'Title must contain between 2 and 100 characters.';
      return;
    }

    this.updating = true;
    this.errorMessage = '';

    const updatedTask: Task = {
      ...this.newTask,
      title,
      description: this.newTask.description?.trim(),
      dueDate: this.newTask.dueDate || undefined
    };

    this.taskService.updateTask(id, updatedTask).subscribe({
      next: (result) => {
        this.tasks = this.tasks.map(task =>
          task.id === id ? result : task
        );

        this.resetForm();
        this.successMessage = 'Task updated successfully!';
        this.updating = false;
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error(error);
        this.errorMessage =
          error.error?.message || 'Unable to update task.';
        this.updating = false;
        this.cdr.detectChanges();
      }
    });
  }

  // CANCEL AND RESET

  cancelEdit(): void {
    this.resetForm();
    this.errorMessage = '';
  }

  resetForm(): void {
    this.newTask = this.emptyTask();
    this.editingTaskId = null;
    this.showCreateForm = false;
    this.saving = false;
    this.updating = false;
  }

  // DELETE TASK

  deleteTask(id: number | undefined): void {
    if (id === undefined) {
      return;
    }

    if (!confirm('Are you sure you want to delete this task?')) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.taskService.deleteTask(id).subscribe({
      next: () => {
        this.tasks = this.tasks.filter(task => task.id !== id);

        if (this.editingTaskId === id) {
          this.resetForm();
        }

        if (this.selectedTask?.id === id) {
          this.selectedTask = null;
        }

        this.successMessage = 'Task deleted successfully!';
        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error(error);

        if (error.status === 404) {
          this.tasks = this.tasks.filter(task => task.id !== id);
          this.successMessage = 'Task was already deleted.';
        } else {
          this.errorMessage = 'Unable to delete task. Please try again.';
        }

        this.cdr.detectChanges();
      }
    });
  }

  // TASK DETAILS

  viewDetails(task: Task): void {
    this.selectedTask = task;
  }

  closeDetails(): void {
    this.selectedTask = null;
  }

  // NAVIGATION

  setPage(page: string): void {
    this.currentPage = page;
    this.resetForm();
    this.selectedTask = null;
    this.successMessage = '';
    this.errorMessage = '';
  }

  get pageTitle(): string {
    return this.currentPage;
  }

  // SEARCH AND FILTER

  get filteredTasks(): Task[] {
    return this.tasks.filter(task => {
      const search = this.searchText.toLowerCase().trim();

      const matchesSearch =
        task.title.toLowerCase().includes(search) ||
        (task.description || '').toLowerCase().includes(search);

      const matchesStatus =
        this.statusFilter === 'ALL' ||
        task.status === this.statusFilter;

      const matchesPriority =
        this.priorityFilter === 'ALL' ||
        task.priority === this.priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }

  // PAGE TASKS AND SORTING

  get pageTasks(): Task[] {
    const today = this.getToday();

    let result = [...this.filteredTasks];

    if (this.currentPage === 'Upcoming') {
      result = result.filter(task =>
        !!task.dueDate &&
        task.dueDate >= today &&
        task.status !== 'COMPLETED'
      );
    }

    if (this.currentPage === 'Completed') {
      result = result.filter(task =>
        task.status === 'COMPLETED'
      );
    }

    if (this.sortBy === 'dueDate') {
      result.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
    }

    if (this.sortBy === 'priority') {
      const priorityOrder: Record<string, number> = {
        HIGH: 1,
        MEDIUM: 2,
        LOW: 3
      };

      result.sort((a, b) =>
        priorityOrder[a.priority] - priorityOrder[b.priority]
      );
    }

    if (this.sortBy === 'createdAt') {
      result.sort((a, b) =>
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    }

    return result;
  }

  // DASHBOARD STATISTICS

  get totalTasks(): number {
    return this.tasks.length;
  }

  get inProgressTasks(): number {
    return this.tasks.filter(
      task => task.status === 'IN_PROGRESS'
    ).length;
  }

  get completedTasks(): number {
    return this.tasks.filter(
      task => task.status === 'COMPLETED'
    ).length;
  }

  get overdueTasks(): number {
    const today = this.getToday();

    return this.tasks.filter(task =>
      !!task.dueDate &&
      task.dueDate < today &&
      task.status !== 'COMPLETED'
    ).length;
  }

  get progressPercentage(): number {
    if (this.totalTasks === 0) {
      return 0;
    }

    return Math.round(
      (this.completedTasks / this.totalTasks) * 100
    );
  }

  get remainingTasks(): number {
    return this.totalTasks - this.completedTasks;
  }

  // DATE HELPERS

  getToday(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  isOverdue(task: Task): boolean {
    return !!task.dueDate &&
      task.dueDate < this.getToday() &&
      task.status !== 'COMPLETED';
  }

  // NOTIFICATIONS

  clearMessages(): void {
    this.successMessage = '';
    this.errorMessage = '';
  }
}
