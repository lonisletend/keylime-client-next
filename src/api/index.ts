import axios, { type AxiosResponse } from 'axios';
import router from '../router';

// 类型定义
export interface User {
  id?: number;
  username?: string;
  email?: string;
  [key: string]: any;
}

export interface AuthForm {
  username: string;
  password: string;
  captcha?: string;
}

export interface Category {
  id: number;
  name: string;
  description?: string;
  planCount?: number;
  [key: string]: any;
}

export interface Plan {
  id?: number;
  title: string;
  description?: string;
  categoryId?: number;
  categoryName?: string;
  startDate?: string;
  endDate?: string;
  startTime?: number;
  endTime?: number;
  status?: string;
  statusName?: string;
  priority?: number;
  complNumRatio?: number;
  currDayRatio?: number;
  countDownDay?: number;
  currDay?: number;
  expDay?: number;
  expNum?: number;
  complNum?: number;
  catId?: number;
  type?: number;
  userId?: number;
  ct?: number;
  ut?: number;
  dt?: number;
  isDeleted?: number;
  [key: string]: any;
}

export interface Task {
  id?: number;
  title: string;
  description?: string;
  content?: string;
  userId?: number;
  status?: string | number;
  priority?: number;
  dueDate?: string;
  complTime?: number;
  ct?: number;
  ut?: number;
  isDeleted?: number;
  scheduleTime?: number;
  planId?: number;
  recurringId?: number | null;
  occurrenceDate?: number | null;
  planTitle?: string;
  categoryId?: number;
  categoryName?: string;
  [key: string]: any;
}

export interface QueryParam {
  page?: number;
  size?: number;
  keyword?: string;
  categoryId?: number;
  catId?: number | null;
  title?: string | null;
  status?: string | number | null;
  [key: string]: any;
}

export interface TaskQueryParam {
  planId?: number | null;
  scheduleTime?: number | null;
}

export interface EmailInfo {
  email: string;
  type?: string;
}

export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data: T;
  success: boolean;
}

// Token 和用户信息管理
export function setToken(token: string): void {
  localStorage.setItem('token', token);
  axios.defaults.headers.common['Authorization'] = getToken();
}

function getToken(): string {
  const token = localStorage.getItem('token');
  return token ? `Bearer ${token}` : '';
}

export function setUserInfo(user: User): void {
  localStorage.setItem('userInfo', JSON.stringify(user));
}

export function getUserInfo(): User {
  const userInfo = localStorage.getItem('userInfo');
  return userInfo ? JSON.parse(userInfo) : {};
}

export function clearLocalInfo(): void {
  localStorage.removeItem('token');
  localStorage.removeItem('userInfo');
  delete axios.defaults.headers.common['Authorization'];
}

axios.defaults.headers.common['Authorization'] = getToken();

const BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

function checkError(error: any): boolean {
  console.log(error.message);
  if (error.response) {
    const status = error.response.status;
    if (status === 401 || status === 403) {
      const currentRoute = router.currentRoute.value;
      clearLocalInfo();
      if (currentRoute.name !== 'Auth' && currentRoute.name !== 'Loading') {
        router.push({
          name: 'Auth',
          query: currentRoute.fullPath && currentRoute.fullPath !== '/'
            ? { redirect: currentRoute.fullPath }
            : undefined,
        });
      }
      return false;
    }
    console.log(error.response);
  } else if (error.request) {
    console.log(error.request);
  } else {
    console.log('Error', error.message);
  }
  return true;
}

// Auth API
export async function initAuth(): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/auth/init`);
    console.log('Init res => ', res);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function authenticate(form: AuthForm): Promise<ApiResponse> {
  try {
    const res = await axios.post(`${BASE_URL}/auth/authenticate`, form);
    console.log(JSON.stringify(res.data));
    return res.data;
  } catch (error) {
    checkError(error);
    throw error; // 重新抛出错误，让调用方处理
  }
}

export async function logout(): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/auth/logout`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

// Category API
export async function getCategoryList(): Promise<ApiResponse<Category[]> | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/category/listAll`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function addCategory(name: string): Promise<ApiResponse<Category> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/category/add`, { name });
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function updateCategory(id: number, name: string): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/category/update`, { id, name });
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function deleteCategory(
  id: number,
  targetCatId?: number | null
): Promise<ApiResponse | undefined> {
  try {
    const payload: { id: number; targetCatId?: number } = { id };
    if (targetCatId !== undefined && targetCatId !== null) {
      payload.targetCatId = targetCatId;
    }
    const res = await axios.post(`${BASE_URL}/category/delete`, payload);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

// Plan API
export async function getPlanList(queryParam: QueryParam): Promise<ApiResponse<Plan[]> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/plan/list`, queryParam);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function getPlan(id: number | string): Promise<ApiResponse<Plan> | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/plan/${id}`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function addPlan(plan: Plan): Promise<ApiResponse<Plan> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/plan/add`, plan);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function updatePlan(plan: Plan): Promise<ApiResponse<Plan> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/plan/update`, plan);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function deletePlan(id: number | string): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/plan/delete`, { id: Number(id) });
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function archivePlan(plan: Pick<Plan, 'id'>): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/plan/archive`, plan);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

// Task API
export async function getTaskList(queryParam: TaskQueryParam): Promise<ApiResponse<Task[]> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/task/list`, queryParam);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function getTaskById(taskId: number | string): Promise<ApiResponse<Task> | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/task/${taskId}`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function addTask(task: Task): Promise<ApiResponse<Task> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/task/add`, task);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function updateTask(task: Task): Promise<ApiResponse<Task> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/task/update`, task);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function scheduleTask(task: Task): Promise<ApiResponse<Task> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/task/schedule`, task);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function completeTask(taskId: number | string): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/task/complete/${taskId}`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function cancelTask(taskId: number | string): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/task/cancel/${taskId}`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function deleteTask(taskId: number | string): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/task/delete`, { id: Number(taskId) });
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function transferTask(
  taskId: number | string,
  targetPlanId: number | string
): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/task/transfer`, {
      id: Number(taskId),
      targetPlanId: Number(targetPlanId),
    });
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

// Test API
export async function test(): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/auth/test`);
    if (res.status === 200) {
      return res.data;
    } else {
      // 报错提示
      console.log(res.status);
      console.log(res);
      return undefined;
    }
  } catch (error) {
    return undefined;
  }
}

export async function getUser(userId: number | string): Promise<ApiResponse<User> | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/test/getUser/${userId}`);
    if (res.status === 200) {
      return res.data;
    } else {
      // 报错提示
      return undefined;
    }
  } catch (error) {
    return undefined;
  }
}

export function getCaptcha(emailInfo: EmailInfo): Promise<AxiosResponse<ApiResponse>> {
  return axios.post(`${BASE_URL}/getCaptcha`, emailInfo);
}

// Web Push API
export interface PushPublicConfig {
  enabled: boolean;
  publicKey: string;
  advanceMinutes: number;
}

export interface PushSubscriptionItem {
  id: number;
  endpointHash: string;
  deviceName: string;
  ct: number;
  ut: number;
}

export interface PushSubscribePayload {
  endpoint: string;
  p256dh: string;
  auth: string;
  deviceName: string;
}

export interface PushTestResult {
  total: number;
  success: number;
  removedInvalid: number;
}

export async function getPushPublicConfig(): Promise<ApiResponse<PushPublicConfig> | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/push/vapid-public-key`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function getPushSubscriptions(): Promise<ApiResponse<PushSubscriptionItem[]> | undefined> {
  try {
    const res = await axios.get(`${BASE_URL}/push/subscriptions`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function subscribePush(payload: PushSubscribePayload): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/push/subscribe`, payload);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function unsubscribePush(payload: { id?: number; endpoint?: string }): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/push/unsubscribe`, payload);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function sendTestPush(endpoint?: string): Promise<ApiResponse<PushTestResult> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/push/test`, endpoint ? { endpoint } : {});
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

// Recurring Task API
export interface RecurringTask {
  id?: number;
  userId?: number;
  planId: number;
  title: string;
  content?: string;
  repeatType: number; // 1-每天 2-工作日 3-每周 4-每月 5-每年
  repeatInterval?: number;
  repeatDays?: string;
  calendarType?: number; // 0-公历 1-农历（每月/每年有效）
  workdayMode?: number; // 0-仅周一至周五 1-中国法定工作日（含调休）
  scheduleTimeOfDay?: string;
  remindEnabled?: number; // 1-开启 0-关闭
  generateCycle: number; // 1-按天 2-按周 3-按月 4-按年
  timezone?: string;
  startDate?: number; // YYYYMMDD
  endDate?: number; // YYYYMMDD, 0=永久
  status?: number; // 1-启用 0-暂停
  lastGeneratedDate?: number;
  generatedCount?: number;
  ct?: number;
  ut?: number;
}

export async function getRecurringTaskList(params: {
  planId?: number;
  status?: number;
}): Promise<ApiResponse<RecurringTask[]> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/recurring-task/list`, params);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function addRecurringTask(payload: RecurringTask): Promise<ApiResponse<RecurringTask> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/recurring-task/add`, payload);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function updateRecurringTask(payload: RecurringTask): Promise<ApiResponse<RecurringTask> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/recurring-task/update`, payload);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function toggleRecurringTask(id: number): Promise<ApiResponse<RecurringTask> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/recurring-task/toggle/${id}`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function deleteRecurringTask(
  id: number,
  deleteFutureTasks: boolean
): Promise<ApiResponse | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/recurring-task/delete`, {
      id,
      deleteFutureTasks,
    });
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}

export async function generateRecurringTaskNow(id: number): Promise<ApiResponse<number> | undefined> {
  try {
    const res = await axios.post(`${BASE_URL}/recurring-task/generate/${id}`);
    return res.data;
  } catch (error) {
    checkError(error);
    return undefined;
  }
}
