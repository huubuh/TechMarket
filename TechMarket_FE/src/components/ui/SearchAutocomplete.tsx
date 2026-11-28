import { useState, type ComponentProps, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import type { QueryKey } from '@tanstack/react-query';
import { ArrowRight, ImageIcon, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Link from '@/components/ui/Link';
import { useSearchSuggestions, type LoadSuggestions, type SearchSuggestion } from '@/components/ui/useSearchSuggestions';
import { cn } from '@/lib/utils';

type SearchInputProps = Pick<ComponentProps<'input'>,
  'id' | 'type' | 'role' | 'aria-autocomplete' | 'aria-expanded' | 'aria-controls' | 'aria-activedescendant'
  | 'autoComplete' | 'enterKeyHint' | 'value' | 'onChange' | 'onFocus' | 'onClick' | 'onKeyDown'
  | 'onCompositionStart' | 'onCompositionEnd'>;

type SearchAutocompleteProps = {
  id: string;
  label: string;
  className?: string;
  value: string;
  onChange: (value: string) => void;
  onSelect?: (id: string) => void;
  queryKey: QueryKey;
  loadSuggestions: LoadSuggestions;
  enabled?: boolean;
  resultsLabel?: string;
  noResultsMessage?: string;
  renderInput: (props: SearchInputProps) => ReactNode;
  submitButton?: ReactNode;
} & (
  | { resultsHref: string; onSearch?: undefined }
  | { resultsHref?: undefined; onSearch: (keyword: string) => void }
);

function SuggestionImage({ url }: { url?: string | null }) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-500">
      {url && !imageFailed ? (
        <img src={url} alt="" className="size-full object-cover" onError={() => setImageFailed(true)} />
      ) : (
        <ImageIcon className="size-5" aria-hidden="true" />
      )}
    </span>
  );
}

function SearchOption({ id, active, href, onClick, className, children }: {
  id: string;
  active: boolean;
  href?: string;
  onClick: () => void;
  className?: string;
  children: ReactNode;
}) {
  const props = {
    id,
    role: 'option',
    tabIndex: -1,
    'aria-selected': active,
    onMouseDown: (event: MouseEvent) => event.preventDefault(),
    onClick,
    className: cn('flex w-full min-w-0 items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-slate-50 aria-selected:bg-cyan-50', className),
  };

  return (
    <li role="presentation">
      {href ? <Link href={href} {...props}>{children}</Link> : <button type="button" {...props}>{children}</button>}
    </li>
  );
}

export default function SearchAutocomplete({
  id, label, className, value, onChange, onSelect, queryKey, loadSuggestions, enabled = true,
  resultsHref, resultsLabel, onSearch, noResultsMessage = 'Không tìm thấy kết quả phù hợp.', renderInput, submitButton,
}: SearchAutocompleteProps) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const [activeId, setActiveId] = useState<string>();
  const keyword = value.trim();
  const canSuggest = enabled && keyword.length >= 2;
  const showSuggestions = isOpen && canSuggest;
  const { suggestions, isLoading, isError } = useSearchSuggestions({
    keyword, active: showSuggestions, paused: isComposing, queryKey, loadSuggestions,
  });
  const listboxId = `${id}-suggestions`;
  const resultsId = `${id}-all-results`;
  const optionId = (item: SearchSuggestion) => `${id}-item-${item.id}`;
  const options = [...suggestions.map(optionId), resultsId];
  const activeIndex = showSuggestions ? options.findIndex((option) => option === activeId) : -1;
  const activeOption = options[activeIndex];

  const close = () => {
    setIsOpen(false);
    setActiveId(undefined);
  };

  const changeValue = (nextValue: string) => {
    setActiveId(undefined);
    setIsOpen(true);
    onChange(nextValue);
  };

  const search = () => {
    close();
    if (resultsHref !== undefined) navigate(resultsHref);
    else onSearch(keyword);
  };

  const choose = (item: SearchSuggestion) => {
    close();
    if (item.href) navigate(item.href);
    else onSelect?.(item.id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (isComposing || event.nativeEvent.isComposing) return;
    if (event.key === 'Enter' && activeOption) {
      event.preventDefault();
      if (activeOption === resultsId) search();
      else choose(suggestions[activeIndex]);
      return;
    }
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (!canSuggest || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;

    event.preventDefault();
    if (!showSuggestions) {
      setIsOpen(true);
      return;
    }
    const lastIndex = options.length - 1;
    const nextIndex = event.key === 'ArrowDown'
      ? Math.min(activeIndex + 1, lastIndex)
      : activeIndex < 0 ? lastIndex : Math.max(activeIndex - 1, 0);
    const nextOption = options[nextIndex];
    setActiveId(nextOption);
    document.getElementById(nextOption)?.scrollIntoView({ block: 'nearest' });
  };

  let status = `${suggestions.length} kết quả gợi ý.`;
  if (suggestions.length === 0) {
    if (isLoading) status = 'Đang tìm…';
    else status = isError ? 'Chưa tải được gợi ý.' : noResultsMessage;
  }

  return (
    <form
      role="search"
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        if (!isComposing) search();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <div className="relative min-w-0 flex-1 [&_input::-webkit-search-cancel-button]:hidden">
        <label htmlFor={id} className="sr-only">{label}</label>
        {renderInput({
          id,
          type: 'search',
          role: 'combobox',
          'aria-autocomplete': 'list',
          'aria-expanded': showSuggestions,
          'aria-controls': showSuggestions ? listboxId : undefined,
          'aria-activedescendant': activeOption,
          autoComplete: 'off',
          enterKeyHint: 'search',
          value,
          onChange: (event) => changeValue(event.target.value),
          onFocus: () => setIsOpen(true),
          onClick: () => setIsOpen(true),
          onKeyDown: handleKeyDown,
          onCompositionStart: () => setIsComposing(true),
          onCompositionEnd: () => setIsComposing(false),
        })}
        {value && (
          <button
            type="button"
            aria-label="Xóa từ khóa"
            onClick={() => {
              changeValue('');
              onSearch?.('');
              document.getElementById(id)?.focus();
            }}
            className="absolute right-1.5 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-cyan-600"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        )}
        {showSuggestions && (
          <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[min(22rem,50dvh)] overflow-y-auto overscroll-contain rounded-[12px] border border-slate-200 bg-white shadow-md">
            <p role="status" className={suggestions.length ? 'sr-only' : 'px-3 pt-3 pb-2 text-sm text-slate-600'}>{status}</p>
            <ul id={listboxId} role="listbox" aria-label="Gợi ý tìm kiếm" className="p-1">
              {suggestions.map((item) => (
                <SearchOption key={item.id} id={optionId(item)} href={item.href} active={optionId(item) === activeOption}
                  onClick={item.href ? close : () => choose(item)}>
                  <SuggestionImage key={item.imageUrl} url={item.imageUrl} />
                  <span className="min-w-0">
                    <span className="line-clamp-2 break-words font-medium text-slate-900">{item.title}</span>
                    {item.subtitle && <span className="block truncate text-xs text-slate-600">{item.subtitle}</span>}
                  </span>
                </SearchOption>
              ))}
              <SearchOption id={resultsId} href={resultsHref} active={activeOption === resultsId}
                onClick={resultsHref ? close : search} className="mt-1 justify-between border-t border-slate-200 py-2.5 font-semibold text-cyan-700">
                <span className="min-w-0 truncate">{resultsLabel ?? `Tìm kiếm "${keyword}"`}</span>
                <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
              </SearchOption>
            </ul>
          </div>
        )}
      </div>
      {submitButton}
    </form>
  );
}
