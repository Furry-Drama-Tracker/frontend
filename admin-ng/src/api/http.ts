import axios from 'axios'
import type { AxiosRequestConfig } from 'axios'

// The single HTTP entry point for new admin-ng feature modules.
//
// Authentication (httpOnly cookies), CSRF headers, 401/419 refresh and the
// login redirect live in utils/axiosConfig.js on the global axios instance.
// This wrapper only unwraps `response.data` so domain API functions can state
// their response type in one place.

export const http = {
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return axios.get<T>(url, config).then((response) => response.data)
  },

  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return axios.post<T>(url, data, config).then((response) => response.data)
  },

  put<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return axios.put<T>(url, data, config).then((response) => response.data)
  },

  patch<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    return axios.patch<T>(url, data, config).then((response) => response.data)
  },

  delete<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    return axios.delete<T>(url, config).then((response) => response.data)
  },
}
