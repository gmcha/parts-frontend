import { useEffect, useState } from "react";

/** 값이 delay(ms) 동안 안정되면 그때 반영. 검색 입력 등 타이핑마다 요청 나가는 걸 막는다. */
export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
