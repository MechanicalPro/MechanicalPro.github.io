import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export function LaunchIntro() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
    }, 680);
    return () => clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{
            y: '-100%',
            opacity: 0.96,
            transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] },
          }}
          className="pointer-events-none fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[#14171F] text-white"
        >
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="flex flex-col items-center"
          >
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-[#2997FF]" />
              <span className="text-lg font-bold tracking-tight text-white sm:text-xl">
                李冠泽
              </span>
              <span className="text-xs font-medium text-white/55">
                机械结构设计岗
              </span>
            </div>

            <div className="mt-4 h-[2px] w-44 overflow-hidden rounded-full bg-white/12">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full origin-left bg-gradient-to-r from-[#0066CC] via-[#2997FF] to-white"
              />
            </div>

            <div className="mt-2.5 font-mono-tech text-[10px] tracking-[0.2em] text-white/40">
              ROBOTICS & PRECISION MECHANICS
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
