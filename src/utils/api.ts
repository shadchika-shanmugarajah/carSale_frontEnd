// API configuration and utilities
// Use environment variable if available, otherwise fall back to production URL
// For local development, create .env.local file with: REACT_APP_API_URL=http://localhost:5000/api
// Backend URL: https://carsale-backend-1.onrender.com
// Note: Backend endpoints use /api prefix (e.g., /api/auth/login)
// If REACT_APP_API_URL includes /api, use it as-is. Otherwise, append /api to endpoints.
const BACKEND_BASE_URL = process.env.REACT_APP_API_URL || 'https://carsale-backend-1.onrender.com';
const API_BASE_URL = BACKEND_BASE_URL.endsWith('/api') 
  ? BACKEND_BASE_URL 
  : BACKEND_BASE_URL + '/api';

// Log the API URL being used (helpful for debugging)
// Always log in all environments to help diagnose 404 errors
console.log('🔗 API Base URL:', API_BASE_URL);
console.log('💡 Environment:', process.env.NODE_ENV);
console.log('💡 REACT_APP_API_URL:', process.env.REACT_APP_API_URL || 'not set (using default)');
if (process.env.NODE_ENV === 'development') {
  console.log('💡 Tip: If you get 404 errors, verify the backend URL is correct');
}

// Helper to get auth token from localStorage
export const getAuthToken = (): string | null => {
  return localStorage.getItem('authToken');
};

// Helper to set auth token
export const setAuthToken = (token: string): void => {
  localStorage.setItem('authToken', token);
};

// Helper to remove auth token
export const removeAuthToken = (): void => {
  localStorage.removeItem('authToken');
  localStorage.removeItem('username');
  localStorage.removeItem('isLoggedIn');
};

// Generic API call function
async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };

  // Add auth token if available
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config: RequestInit = {
    ...options,
    headers,
  };

  try {
    // Construct full URL - ensure no double slashes
    const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
    const endpointPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${endpointPath}`;
    
    // Always log the URL for debugging (especially helpful for 404 errors)
    console.log(`📡 API Call: ${options.method || 'GET'} ${url}`, {
      baseUrl: API_BASE_URL,
      endpoint,
      constructedUrl: url
    });
    
    const response = await fetch(url, config);
    
    // Handle non-JSON responses or errors
    if (!response.ok) {
      // Try to get error message from response
      let errorData: any;
      const contentType = response.headers.get('content-type');
      
      if (contentType && contentType.includes('application/json')) {
        try {
          errorData = await response.json();
        } catch {
          errorData = { message: `HTTP error! status: ${response.status}` };
        }
      } else {
        const text = await response.text().catch(() => '');
        errorData = { 
          message: text || `HTTP error! status: ${response.status}`,
          statusText: response.statusText
        };
      }
      
      // Always log errors for debugging (especially helpful for 404 errors)
      console.error('❌ API Error Response:', {
        status: response.status,
        statusText: response.statusText,
        endpoint,
        url,
        baseUrl: API_BASE_URL,
        errorData,
        headers: Object.fromEntries(response.headers.entries())
      });
      
      // Create error with helpful message for 404
      let errorMessage = errorData.message || errorData.error || 'API request failed';
      
      if (response.status === 404) {
        // Check if this might be a CORS preflight issue
        const isCorsIssue = response.headers.get('access-control-allow-origin') === null && 
                           options.method && options.method !== 'GET' && options.method !== 'HEAD';
        
        errorMessage = `Endpoint not found (404).\n\n` +
          `Full URL: ${url}\n` +
          `Base URL: ${baseUrl}\n` +
          `Endpoint: ${endpoint}\n` +
          `Method: ${options.method || 'GET'}\n\n` +
          `Possible issues:\n` +
          `1. Backend URL might be incorrect (check environment variable REACT_APP_API_URL)\n` +
          `2. Backend might not be running or accessible\n` +
          `3. Backend endpoint path might be different\n` +
          `4. CORS preflight might be failing (check browser network tab for OPTIONS request)\n` +
          `5. Check browser console and network tab for more details\n\n` +
          `Current API_BASE_URL: ${API_BASE_URL}\n` +
          `Environment: ${process.env.NODE_ENV}\n` +
          `REACT_APP_API_URL: ${process.env.REACT_APP_API_URL || 'not set (using default)'}`;
        
        if (isCorsIssue) {
          errorMessage += `\n\n⚠️ This might be a CORS issue. Check if the backend allows requests from this origin.`;
        }
      }
      
      const error: any = new Error(errorMessage);
      error.status = response.status;
      error.data = errorData;
      error.endpoint = endpoint;
      error.url = url;
      error.baseUrl = baseUrl;
      throw error;
    }

    const data = await response.json();
    if (process.env.NODE_ENV === 'development') {
      console.log(`✅ API Success: ${endpoint}`, data);
    }
    return data;
  } catch (error: any) {
    // Enhanced error logging
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
      const endpointPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      const url = `${baseUrl}${endpointPath}`;
      
      // Check if it's likely a CORS issue
      const isLikelyCors = error.message.includes('CORS') || 
                          error.message.includes('cross-origin') ||
                          error.message.includes('Failed to fetch') ||
                          error.message.includes('NetworkError');
      
      console.error('🌐 Network Error - Unable to connect to backend:', {
        url,
        error: error.message,
        baseUrl: API_BASE_URL,
        environment: process.env.NODE_ENV,
        reactAppApiUrl: process.env.REACT_APP_API_URL || 'not set',
        isLikelyCors,
        suggestion: isLikelyCors 
          ? 'This might be a CORS issue. Check if backend allows requests from this origin.' 
          : 'Check if backend is running and accessible'
      });
      
      let errorMessage = `Cannot connect to backend server at ${baseUrl}.\n\n`;
      
      if (isLikelyCors) {
        errorMessage += `⚠️ CORS Error: The backend might not allow requests from this origin.\n\n`;
        errorMessage += `Please check:\n`;
        errorMessage += `1. Backend CORS configuration allows requests from: ${typeof window !== 'undefined' ? window.location.origin : 'your Vercel domain'}\n`;
        errorMessage += `2. Backend is running and not sleeping (Render free tier sleeps after inactivity)\n`;
        errorMessage += `3. Environment variable REACT_APP_API_URL is set in Vercel: ${process.env.REACT_APP_API_URL || 'NOT SET'}\n`;
        errorMessage += `4. Backend URL is correct: ${API_BASE_URL}\n`;
      } else {
        errorMessage += `Please check:\n`;
        errorMessage += `1. Backend is running and accessible\n`;
        errorMessage += `2. Environment variable REACT_APP_API_URL is set in Vercel: ${process.env.REACT_APP_API_URL || 'NOT SET'}\n`;
        errorMessage += `3. Backend URL is correct: ${API_BASE_URL}\n`;
        errorMessage += `4. Network connectivity is working\n`;
      }
      
      const networkError: any = new Error(errorMessage);
      networkError.isNetworkError = true;
      networkError.isCorsError = isLikelyCors;
      networkError.url = url;
      networkError.baseUrl = baseUrl;
      throw networkError;
    }
    
    // If error was already processed (has status property), re-throw it
    if (error.status) {
      throw error;
    }
    
    // Handle other unexpected errors
    const baseUrl = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
    const endpointPath = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${endpointPath}`;
    
    console.error('❌ API call error:', {
      endpoint,
      url,
      error: error.message || error,
    });
    throw error;
  }
}

// Auth API
export const authAPI = {
  login: async (username: string, password: string) => {
    const response = await apiCall<{ token: string; user: { id: string; username: string } }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }
    );
    
    // Save token and user info
    if (response.token) {
      setAuthToken(response.token);
      localStorage.setItem('username', response.user.username);
      localStorage.setItem('userId', response.user.id);
      localStorage.setItem('isLoggedIn', 'true');
    }
    
    return response;
  },

  register: async (username: string, password: string) => {
    return await apiCall<{ message: string; user: { id: string; username: string } }>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      }
    );
  },

  logout: () => {
    removeAuthToken();
  },

  changePassword: async (currentPassword: string, newPassword: string) => {
    return await apiCall<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  adminResetPassword: async (userId: string, newPassword: string) => {
    return await apiCall<{ message: string }>('/auth/admin/reset-password', {
      method: 'POST',
      body: JSON.stringify({ userId, newPassword }),
    });
  },

  getAllUsers: async () => {
    return await apiCall<{ users: Array<{ _id: string; username: string; role: string }> }>('/auth/users');
  },
};

// Expense API
export interface Expense {
  _id?: string;
  category: string;
  description: string;
  amount: number;
  date: string;
  currency: 'USD' | 'LKR' | 'EUR' | 'JPY' | string;
  paymentMethod?: string;
  notes?: string;
  createdBy?: any;
  createdAt?: string;
  updatedAt?: string;
}

export interface ExpenseListResponse {
  expenses: Expense[];
  totalPages: number;
  currentPage: number;
  total: number;
}

export const expenseAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    category?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<ExpenseListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.category) queryParams.append('category', params.category);
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);

    const queryString = queryParams.toString();
    return await apiCall<ExpenseListResponse>(
      `/expenses${queryString ? `?${queryString}` : ''}`
    );
  },

  getById: async (id: string): Promise<{ expense: Expense }> => {
    return await apiCall<{ expense: Expense }>(`/expenses/${id}`);
  },

  create: async (expense: Omit<Expense, '_id'>): Promise<{ message: string; expense: Expense }> => {
    return await apiCall<{ message: string; expense: Expense }>('/expenses', {
      method: 'POST',
      body: JSON.stringify(expense),
    });
  },

  update: async (id: string, expense: Partial<Expense>): Promise<{ message: string; expense: Expense }> => {
    return await apiCall<{ message: string; expense: Expense }>(`/expenses/${id}`, {
      method: 'PUT',
      body: JSON.stringify(expense),
    });
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return await apiCall<{ message: string }>(`/expenses/${id}`, {
      method: 'DELETE',
    });
  },

  getStats: async (params?: {
    startDate?: string;
    endDate?: string;
  }): Promise<{
    summary: {
      totalAmount: number;
      averageAmount: number;
      count: number;
      categories: string[];
    };
    categoryBreakdown: Array<{
      _id: string;
      total: number;
      count: number;
    }>;
  }> => {
    const queryParams = new URLSearchParams();
    if (params?.startDate) queryParams.append('startDate', params.startDate);
    if (params?.endDate) queryParams.append('endDate', params.endDate);

    const queryString = queryParams.toString();
    return await apiCall(
      `/expenses/stats/summary${queryString ? `?${queryString}` : ''}`
    );
  },
};

// Vehicle Order API
export interface VehicleOrder {
  _id?: string;
  orderNumber: string;
  orderDate: string;
  customerName: string;
  customerContact: string;
  customerNIC?: string;
  vehicleDetails: {
    brand: string;
    model: string;
    year: number;
    color: string;
    engineNo?: string;
    specifications?: string;
  };
  pricing: {
    vehiclePrice: number;
    taxes: number;
    fees: number;
    totalAmount: number;
  };
  advancePayment: number;
  balanceAmount: number;
  orderStatus: 'pending' | 'confirmed' | 'in_transit' | 'arrived' | 'delivered' | 'cancelled';
  expectedArrivalDate?: string;
  actualArrivalDate?: string;
  deliveryDate?: string;
  notes?: string;
  timeline: {
    date: string;
    status: string;
    description: string;
  }[];
  movedToInventory?: boolean;
  inventoryItemId?: string;
  movedToInventoryDate?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface VehicleOrderListResponse {
  orders: VehicleOrder[];
  totalPages: number;
  currentPage: number;
  total: number;
}

// Vehicle Order API endpoints
export const vehicleOrderAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    orderType?: 'customer' | 'import'; // Filter by order type
  }): Promise<VehicleOrderListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);
    if (params?.orderType) queryParams.append('orderType', params.orderType);

    const queryString = queryParams.toString();
    return await apiCall<VehicleOrderListResponse>(
      `/vehicle-orders${queryString ? `?${queryString}` : ''}`
    );
  },

  getById: async (id: string): Promise<{ order: VehicleOrder }> => {
    return await apiCall<{ order: VehicleOrder }>(`/vehicle-orders/${id}`);
  },

  create: async (order: Omit<VehicleOrder, '_id'>): Promise<{ message: string; order: VehicleOrder }> => {
    return await apiCall<{ message: string; order: VehicleOrder }>('/vehicle-orders', {
      method: 'POST',
      body: JSON.stringify(order),
    });
  },

  update: async (id: string, order: Partial<VehicleOrder>): Promise<{ message: string; order: VehicleOrder }> => {
    return await apiCall<{ message: string; order: VehicleOrder }>(`/vehicle-orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(order),
    });
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return await apiCall<{ message: string }>(`/vehicle-orders/${id}`, {
      method: 'DELETE',
    });
  },

  moveToInventory: async (id: string): Promise<{ message: string; order: VehicleOrder; inventoryItem: InventoryItem }> => {
    return await apiCall<{ message: string; order: VehicleOrder; inventoryItem: InventoryItem }>(
      `/vehicle-orders/${id}/move-to-inventory`,
      {
        method: 'POST',
      }
    );
  },
};

// Customer API
export interface Customer {
  _id?: string;
  name: string;
  title?: 'Mr.' | 'Mrs.' | 'Ms.' | 'Miss' | 'Dr.';
  contact: string;
  email?: string;
  address?: string;
  nic?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CustomerListResponse {
  customers: Customer[];
  totalPages: number;
  currentPage: number;
  total: number;
}

export const customerAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
  }): Promise<CustomerListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.search) queryParams.append('search', params.search);

    const queryString = queryParams.toString();
    return await apiCall<CustomerListResponse>(
      `/customers${queryString ? `?${queryString}` : ''}`
    );
  },

  getById: async (id: string): Promise<{ customer: Customer }> => {
    return await apiCall<{ customer: Customer }>(`/customers/${id}`);
  },

  create: async (customer: Omit<Customer, '_id'>): Promise<{ message: string; customer: Customer }> => {
    return await apiCall<{ message: string; customer: Customer }>('/customers', {
      method: 'POST',
      body: JSON.stringify(customer),
    });
  },

  update: async (id: string, customer: Partial<Customer>): Promise<{ message: string; customer: Customer }> => {
    return await apiCall<{ message: string; customer: Customer }>(`/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(customer),
    });
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return await apiCall<{ message: string }>(`/customers/${id}`, {
      method: 'DELETE',
    });
  },
};

// Inventory API
export interface InventoryItem {
  _id?: string;
  model: string;
  brand: string;
  year: number;
  color: string;
  vin?: string; // Chassis Number
  chassisNo?: string; // Alternative Chassis Number field
  engineNo?: string; // Engine Number
  licensePlate?: string;
  fuelType: 'gasoline' | 'diesel' | 'hybrid' | 'electric';
  engineSize?: string;
  transmission?: string;
  mileage?: number;
  purchasePrice: number;
  sellingPrice?: number;
  currency: string;
  status: 'available' | 'reserved' | 'sold';
  location?: string;
  notes?: string;
  images?: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface InventoryListResponse {
  items: InventoryItem[];
  totalPages: number;
  currentPage: number;
  total: number;
}

export const inventoryAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    brand?: string;
  }): Promise<InventoryListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);
    if (params?.brand) queryParams.append('brand', params.brand);

    const queryString = queryParams.toString();
    return await apiCall<InventoryListResponse>(
      `/inventory${queryString ? `?${queryString}` : ''}`
    );
  },

  getById: async (id: string): Promise<{ item: InventoryItem }> => {
    return await apiCall<{ item: InventoryItem }>(`/inventory/${id}`);
  },

  create: async (item: Omit<InventoryItem, '_id'>): Promise<{ message: string; item: InventoryItem }> => {
    return await apiCall<{ message: string; item: InventoryItem }>('/inventory', {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  update: async (id: string, item: Partial<InventoryItem>): Promise<{ message: string; item: InventoryItem }> => {
    return await apiCall<{ message: string; item: InventoryItem }>(`/inventory/${id}`, {
      method: 'PUT',
      body: JSON.stringify(item),
    });
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return await apiCall<{ message: string }>(`/inventory/${id}`, {
      method: 'DELETE',
    });
  },
};

// Transaction API
export interface Transaction {
  _id?: string;
  customerId: string;
  vehicleId?: string;
  type: 'reservation' | 'sale' | 'leasing' | 'refund';
  status: 'pending' | 'partial_paid' | 'fully_paid' | 'completed' | 'overdue' | 'cancelled';
  invoiceNumber?: string;
  reservationDate?: string;
  completionDate?: string;
  currency: string;
  vehicleDetails: {
    brand: string;
    model: string;
    year: number;
    color: string;
    vin?: string;
    licensePlate?: string;
  };
  pricing: {
    vehiclePrice: number;
    taxes: number;
    fees: number;
    discount: number;
    totalAmount: number;
  };
  totalPaid: number;
  balanceRemaining: number;
  payments?: {
    date: string;
    amount: number;
    method: string;
    reference?: string;
  }[];
  notes?: string;
  paymentMode?: 'cash' | 'bank_transfer' | 'leasing';
  isLeasing?: boolean;
  leasingDetails?: {
    leasingCompanyId: string;
    leasingCompanyName: string;
    leasingCompanyBranch?: string;
    leaseReferenceNo: string;
    downPayment: number;
    leasingAmount: number;
    monthlyInstallment: number;
    tenure: number;
    startDate: string;
    endDate: string;
    interestRate?: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface TransactionListResponse {
  transactions: Transaction[];
  totalPages: number;
  currentPage: number;
  total: number;
}

export const transactionAPI = {
  getAll: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    type?: string;
  }): Promise<TransactionListResponse> => {
    const queryParams = new URLSearchParams();
    if (params?.page) queryParams.append('page', params.page.toString());
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.status) queryParams.append('status', params.status);
    if (params?.type) queryParams.append('type', params.type);

    const queryString = queryParams.toString();
    return await apiCall<TransactionListResponse>(
      `/transactions${queryString ? `?${queryString}` : ''}`
    );
  },

  getById: async (id: string): Promise<{ transaction: Transaction }> => {
    return await apiCall<{ transaction: Transaction }>(`/transactions/${id}`);
  },

  create: async (transaction: Omit<Transaction, '_id'>): Promise<{ message: string; transaction: Transaction }> => {
    return await apiCall<{ message: string; transaction: Transaction }>('/transactions', {
      method: 'POST',
      body: JSON.stringify(transaction),
    });
  },

  update: async (id: string, transaction: Partial<Transaction>): Promise<{ message: string; transaction: Transaction }> => {
    return await apiCall<{ message: string; transaction: Transaction }>(`/transactions/${id}`, {
      method: 'PUT',
      body: JSON.stringify(transaction),
    });
  },

  delete: async (id: string): Promise<{ message: string }> => {
    return await apiCall<{ message: string }>(`/transactions/${id}`, {
      method: 'DELETE',
    });
  },
};

export default {
  auth: authAPI,
  expenses: expenseAPI,
  vehicleOrders: vehicleOrderAPI,
  customers: customerAPI,
  inventory: inventoryAPI,
  transactions: transactionAPI,
};

