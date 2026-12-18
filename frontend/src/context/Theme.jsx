import { createContext, useContext, useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const Theme = createContext(null);
export const useTheme = () => useContext(Theme);

export function ThemeProvider({ children }) {
  const [light, setLight] = useState(document.documentElement.dataset.theme === 'light');
  useEffect(() => {
    document.querySelector('meta[name="theme-color"]').content = light ? '#fbf9ef' : '#151410';
  }, [light]);

  function toggleTheme() {
    const next = light ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('dp:theme', next);
    } catch {
      /* storage is optional */
    }
    setLight(!light);
  }
  return <Theme.Provider value={{ light, toggleTheme }}>{children}</Theme.Provider>;
}

export function ThemeButton() {
  const { light, toggleTheme } = useTheme();
  const label = 'Switch to ' + (light ? 'dark' : 'light') + ' theme';
  return (
    <button className="icon-btn" onClick={toggleTheme} aria-label={label} title={label}>
      {light ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
