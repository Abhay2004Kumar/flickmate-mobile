import * as React from "react"
import { useIsMobile } from "./use-mobile"

export function useMobileDropdown() {
  const isMobile = useIsMobile()
  
  const getMobileDropdownProps = React.useCallback(() => {
    if (!isMobile) {
      return {}
    }
    
    return {
      // On mobile, prefer bottom alignment and add mobile-specific classes
      side: "bottom" as const,
      align: "end" as const,
      sideOffset: 8,
      alignOffset: 0,
      // Add collision padding to prevent dropdown from going off-screen
      collisionPadding: 16,
      // Ensure dropdown stays within viewport
      avoidCollisions: true,
      sticky: "always" as const,
    }
  }, [isMobile])
  
  const getMobileDropdownContentClass = React.useCallback(() => {
    if (!isMobile) {
      return ""
    }
    
    return "dropdown-mobile animate-in slide-in-from-top-2 fade-in-0 zoom-in-95 duration-200"
  }, [isMobile])
  
  const getMobileTriggerClass = React.useCallback(() => {
    if (!isMobile) {
      return ""
    }
    
    return "btn-touch"
  }, [isMobile])
  
  return {
    isMobile,
    getMobileDropdownProps,
    getMobileDropdownContentClass,
    getMobileTriggerClass
  }
}