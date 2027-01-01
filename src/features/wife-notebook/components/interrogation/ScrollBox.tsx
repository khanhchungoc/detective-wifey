import React, { useEffect, useState } from 'react';

/** Bounded scroll area that fades its bottom edge while there is more text below. */
export const ScrollBox = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement> & { className: string }>(
  ({ className, children, ...props }, ref) => {
    const [box, setBox] = useState<HTMLDivElement | null>(null);
    const [hasMore, setHasMore] = useState(false);

    const measure = () => {
      if (box) setHasMore(box.scrollHeight - box.scrollTop - box.clientHeight > 2);
    };
    useEffect(measure);

    return (
      <div
        {...props}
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
