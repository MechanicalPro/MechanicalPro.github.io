import { motion } from 'framer-motion';

interface MetricCardProps {
  value: string;
  label: string;
  detail?: string;
  accent?: 'orange' | 'blue' | 'white';
}

export function MetricCard({
  value,
  label,
  detail,
  accent = 'white',
}: MetricCardProps) {
  const colorMap = {
    orange: 'from-[#FF5500] via-[#FF8547] to-[#FFB38A]',
    blue: 'from-[#2997FF] via-[#66B8FF] to-[#B3DCFF]',
    white: 'from-white via-white to-white/70',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.45 }}
      className="glass-panel glass-panel-hover rounded-2xl p-4 sm:p-5"
    >
      <div
        className={`font-mono-tech bg-gradient-to-br bg-clip-text text-2xl font-semibold tracking-tight text-transparent sm:text-3xl ${colorMap[accent]}`}
      >
        {value}
      </div>
      <div className="mt-1.5 text-xs font-medium text-white/85">{label}</div>
      {detail && <div className="mt-0.5 text-[11px] text-white/45">{detail}</div>}
    </motion.div>
  );
}
