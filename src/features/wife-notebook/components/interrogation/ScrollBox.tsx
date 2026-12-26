import React, { useEffect, useState } from 'react';

/** Bounded scroll area that fades its bottom edge while there is more text below. */
export const ScrollBox = React.forwardRef<HTMLDivElement, React.PropsWithChildren<{ className: string }>>(
  ({ className, children }, ref) => {
    const [box, setBox] = useState<HTMLDivElement | null>(null);
    const [hasMore, setHasMore] = useState(false);

    const measure = () => {
      if (box) setHasMore(box.scrollHeight - box.scrollTop - box.clientHeight > 2);
    };
    useEffect(measure);

    return (
      <div
        ref={(node) => {
          if (node !== box) setBox(node);
          if (typeof ref === 'function') ref(node);
          else if (ref) ref.current = node;
        }}
        onScroll={measure}
        data-more={hasMore}
        className={`interrogation-scroll relative overflow-y-auto ${className}`}
      >
        {children}
      </div>
    );
  },
);
ScrollBox.displayName = 'ScrollBox';
