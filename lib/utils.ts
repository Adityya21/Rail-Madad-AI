import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { ComplaintStatus, ComplaintPriority, ComplaintCategory } from "@/types"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function formatRelativeTime(date: Date | string): string {
  const now = new Date()
  const targetDate = new Date(date)
  const diffInSeconds = Math.floor((now.getTime() - targetDate.getTime()) / 1000)

  if (diffInSeconds < 60) {
    return "just now"
  } else if (diffInSeconds < 3600) {
    const minutes = Math.floor(diffInSeconds / 60)
    return `${minutes} minute${minutes !== 1 ? "s" : ""} ago`
  } else if (diffInSeconds < 86400) {
    const hours = Math.floor(diffInSeconds / 3600)
    return `${hours} hour${hours !== 1 ? "s" : ""} ago`
  } else if (diffInSeconds < 604800) {
    const days = Math.floor(diffInSeconds / 86400)
    return `${days} day${days !== 1 ? "s" : ""} ago`
  } else {
    return formatDate(date)
  }
}

export function getStatusColor(status: ComplaintStatus): string {
  const statusColors: Record<ComplaintStatus, string> = {
    new: "status-new",
    assigned: "status-assigned",
    in_progress: "status-in-progress",
    pending_admin_approval: "status-pending",
    resolved: "status-resolved",
    closed: "status-closed",
    rejected: "status-rejected",
  }
  return statusColors[status] || "bg-gray-100 text-gray-800"
}

export function getPriorityColor(priority: ComplaintPriority): string {
  const priorityColors: Record<ComplaintPriority, string> = {
    low: "priority-low",
    medium: "priority-medium",
    high: "priority-high",
    critical: "priority-critical",
  }
  return priorityColors[priority] || "bg-gray-100 text-gray-800"
}

export function getStatusLabel(status: ComplaintStatus): string {
  const statusLabels: Record<ComplaintStatus, string> = {
    new: "New",
    assigned: "Assigned",
    in_progress: "In Progress",
    pending_admin_approval: "Pending Admin Approval",
    resolved: "Resolved",
    closed: "Closed",
    rejected: "Rejected",
  }
  return statusLabels[status] || status
}

export function getPriorityLabel(priority: ComplaintPriority): string {
  const priorityLabels: Record<ComplaintPriority, string> = {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  }
  return priorityLabels[priority] || priority
}

export function getCategoryLabel(category: ComplaintCategory): string {
  const categoryLabels: Record<ComplaintCategory, string> = {
    cleanliness: "Cleanliness",
    food_quality: "Food Quality",
    staff_behavior: "Staff Behavior",
    security: "Security",
    facilities: "Facilities",
    delay: "Delay",
    technical: "Technical",
    booking: "Booking",
    refund: "Refund",
    other: "Other",
  }
  return categoryLabels[category] || category
}

export function truncateText(text: string, length: number = 100): string {
  if (text.length <= length) return text
  return text.substring(0, length) + "..."
}

export function generateComplaintId(): string {
  const timestamp = Date.now().toString(36)
  const randomPart = Math.random().toString(36).substring(2, 8)
  return `RM-${timestamp}-${randomPart}`.toUpperCase()
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes"
  
  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
}

export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
  return phoneRegex.test(phone.replace(/\s|-/g, ""))
}

export function capitalizeFirstLetter(string: string): string {
  return string.charAt(0).toUpperCase() + string.slice(1)
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w ]+/g, "")
    .replace(/ +/g, "-")
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout
  return (...args: Parameters<T>) => {
    clearTimeout(timeout)
    timeout = setTimeout(() => func(...args), wait)
  }
}