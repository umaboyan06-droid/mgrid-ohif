import { useEffect } from 'react';

// usePageTitle updates the browser tab title.
// Keeping this in a hook makes it easy to add app name suffixing or analytics later.
function usePageTitle(title) {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = title ? `${title} | Mini SHealth` : 'Mini SHealth';

    // Cleanup restores the previous title if the component unmounts.
    return () => {
      document.title = previousTitle;
    };
  }, [title]);
}

export default usePageTitle;
