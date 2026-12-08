import React from 'react';

interface SettingRowProps {
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  alignTop?: boolean;
}

export const SettingRow: React.FC<SettingRowProps> = ({
  title,
  description,
  children,
  alignTop = false,
}) => (
  <div
    className={`flex flex-col sm:flex-row sm:justify-between gap-3 sm:gap-8 py-4 px-5 ${
      alignTop ? 'sm:items-start' : 'sm:items-center'
    }`}
  >
    <div className="min-w-0 flex-1">
      <div className="text-xs font-semibold text-text">{title}</div>
      {description && <div className="text-[11px] text-muted mt-0.5 leading-relaxed">{description}</div>}
    </div>
    <div className="w-full sm:w-[280px] flex-none flex justify-start sm:justify-end">{children}</div>
  </div>
);
