import React, { useEffect } from 'react';
import { useA11yStore } from '@/store/useA11yStore';

export const AriaLiveRegion: React.FC = () => {
  const { announcement, announcementPoliteness, clearAnnouncement } = useA11yStore();

  useEffect(() => {
    if (announcement) {
      const timer = setTimeout(() => {
        clearAnnouncement();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [announcement, clearAnnouncement]);

  return (
    <>
      {/* Polite announcer for normal navigation and informative updates */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
        id="a11y-announcer-polite"
      >
        {announcementPoliteness === 'polite' ? announcement : ''}
      </div>

      {/* Assertive announcer for urgent safety, collision, or error alerts */}
      <div
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
        id="a11y-announcer-assertive"
      >
        {announcementPoliteness === 'assertive' ? announcement : ''}
      </div>
    </>
  );
};
