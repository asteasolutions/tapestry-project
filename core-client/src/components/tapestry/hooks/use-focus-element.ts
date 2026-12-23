import { useSearchParams } from 'react-router'

export function useFocusElement<T extends Record<string, string>>() {
  const [searchParams, setSearchParams] = useSearchParams()

  return (id: string, params?: T) => {
    setSearchParams({ focus: id, ...params }, { replace: searchParams.get('focus') === id })
  }
}
