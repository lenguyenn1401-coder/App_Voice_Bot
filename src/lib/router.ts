import { useCallback, useEffect, useState } from 'react';
import type { NavSection } from '../components/AppShell';

/**
 * Bộ định tuyến nhỏ dựa trên History API (không cần thư viện ngoài).
 * Mỗi màn hình có một đường dẫn riêng để có thể chia sẻ link, dùng nút Back/Forward
 * của trình duyệt và tải lại trang mà vẫn ở đúng màn hình.
 */
export const ROUTES: Record<NavSection, string> = {
  home: '/',
  projects: '/projects',
  project_voicebot: '/projects/voice-bot',
  project_car: '/projects/stem-car',
  project_grill: '/projects/smart-grill',
  schedule: '/schedule',
  devices: '/devices',
  sensors: '/sensors',
  history: '/history',
  notifications: '/notifications',
  users: '/users',
  settings: '/settings',
};

const PAGE_TITLES: Record<NavSection, string> = {
  home: 'Trang chủ',
  projects: 'Dự án & Task',
  project_voicebot: 'Voice Bot AI',
  project_car: 'Xe STEM',
  project_grill: 'Bếp nướng thông minh',
  schedule: 'Lịch tuần & Nhắc lịch',
  devices: 'Thiết bị',
  sensors: 'Dữ liệu cảm biến',
  history: 'Lịch sử hoạt động',
  notifications: 'Thông báo',
  users: 'Người dùng & Quyền',
  settings: 'Cài đặt',
};

export function pathToNav(pathname: string): NavSection {
  const clean = pathname.replace(/\/+$/, '') || '/';
  const found = (Object.keys(ROUTES) as NavSection[]).find((k) => ROUTES[k] === clean);
  return found ?? 'home';
}

export function useRoute(): [NavSection, (nav: NavSection, opts?: { replace?: boolean }) => void] {
  const [nav, setNav] = useState<NavSection>(() => pathToNav(window.location.pathname));

  useEffect(() => {
    const onPop = () => setNav(pathToNav(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    document.title = `${PAGE_TITLES[nav]} · TP STEM Control`;
    // Chuẩn hóa URL lạ (ví dụ /abc) về đường dẫn hợp lệ của màn hình đang hiển thị.
    if (window.location.pathname !== ROUTES[nav]) {
      window.history.replaceState(null, '', ROUTES[nav]);
    }
  }, [nav]);

  const navigate = useCallback((next: NavSection, opts?: { replace?: boolean }) => {
    const url = ROUTES[next];
    if (window.location.pathname !== url) {
      if (opts?.replace) window.history.replaceState(null, '', url);
      else window.history.pushState(null, '', url);
    }
    setNav(next);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  return [nav, navigate];
}
