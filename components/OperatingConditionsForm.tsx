import React, { useState, useEffect } from 'react';
import type { OperatingConditions } from '../types';

interface OperatingConditionsFormProps {
  conditions: OperatingConditions;
  setConditions: React.Dispatch<React.SetStateAction<OperatingConditions>>;
}

interface FormField {
  id: keyof OperatingConditions;
  label: string;
  unit: string;
  step: number;
}

const customFields: FormField[] = [
  { id: 'Udd', label: 'DC Bus Voltage', unit: 'V', step: 1 },
  { id: 'Iavg', label: 'Avg. Device Current', unit: 'A', step: 0.1 },
  { id: 'Irms', label: 'RMS Device Current', unit: 'A', step: 0.1 },
  { id: 'Ion', label: 'Turn-On Current', unit: 'A', step: 0.1 },
  { id: 'Ioff', label: 'Turn-Off Current', unit: 'A', step: 0.1 },
  { id: 'If_avg', label: 'Avg. Diode Current', unit: 'A', step: 0.1 },
  { id: 'If_rms', label: 'RMS Diode Current', unit: 'A', step: 0.1 },
  { id: 'fsw', label: 'Switching Frequency', unit: 'kHz', step: 1 },
  { id: 'duty', label: 'Duty Cycle', unit: '', step: 0.01 },
  { id: 'Tj', label: 'Junction Temp.', unit: '°C', step: 1 },
  { id: 'Vgate', label: 'Gate Drive Voltage', unit: 'V', step: 0.1 },
];

const InputField: React.FC<{
  field: Omit<FormField, 'id'> & { id: string };
  value: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}> = ({ field, value, onChange }) => (
  <div>
    <label htmlFor={field.id} className="block text-sm font-medium text-gray-300">
      {field.label}
    </label>
    <div className="mt-1 relative rounded-md shadow-sm">
      <input
        type="number"
        name={field.id}
        id={field.id}
        className="block w-full pl-3 pr-12 sm:text-sm rounded-md bg-gray-800 border-gray-600 focus:ring-indigo-500 focus:border-indigo-500"
        value={value}
        onChange={onChange}
        step={field.step}
        min="0"
        max={field.id === 'duty' ? 1 : undefined}
      />
      <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
        <span className="text-gray-400 sm:text-sm">{field.unit}</span>
      </div>
    </div>
  </div>
);

export const OperatingConditionsForm: React.FC<OperatingConditionsFormProps> = ({ conditions, setConditions }) => {
  const [mode, setMode] = useState<'Custom' | 'Buck' | 'PSFB'>('Custom');
  
  const [buckInputs, setBuckInputs] = useState({
    Vin: 400.0,
    Vo: 300.0,
    Po: 1000.0,
    L: 1500, // in µH
  });

  useEffect(() => {
    if (mode === 'Buck') {
      const { Vin, Vo, Po, L } = buckInputs;
      const { fsw, Tj, Vgate } = conditions;

      if (Vo <= 0 || Vin <= 0 || Po < 0 || L <= 0 || Vo >= Vin) {
        setConditions(prev => ({
          ...prev,
          Udd: Vin,
          Iavg: 0, Irms: 0, If_avg: 0, If_rms: 0, duty: Vin > 0 ? Vo / Vin : 0, Ion: 0, Ioff: 0,
        }));
        return;
      }

      const Io = Po / Vo;
      const D = Vo / Vin;
      
      const fsw_hz = fsw * 1000;
      const L_H = L * 1e-6;
      const delta_iL = (1 - D) * Vo / (L_H * fsw_hz);
      const I_on = Io - delta_iL / 2;
      const I_off = Io + delta_iL / 2;
      
      const mosfet_I_avg = Io * D;
      const diode_I_avg = (1 - D) * Io;

      // More accurate RMS calculations including ripple current
      const mosfet_I_rms_accurate = Math.sqrt(D * (Math.pow(Io, 2) + Math.pow(delta_iL, 2) / 12));
      const diode_I_rms_accurate = Math.sqrt((1 - D) * (Math.pow(Io, 2) + Math.pow(delta_iL, 2) / 12));

      setConditions({
        ...conditions,
        Udd: Vin,
        Iavg: mosfet_I_avg,
        Irms: mosfet_I_rms_accurate,
        If_avg: diode_I_avg,
        If_rms: diode_I_rms_accurate,
        duty: D,
        Ion: I_on > 0 ? I_on : 0,
        Ioff: I_off,
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, buckInputs, conditions.fsw, conditions.Tj, conditions.Vgate]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setConditions(prev => ({
      ...prev,
      [name]: Number(value),
    }));
  };

  const handleBuckChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setBuckInputs(prev => ({
      ...prev,
      [name]: Number(value),
    }));
  };
  
  const buckSpecificFields = [
    { id: 'Vin', label: 'Input Voltage', unit: 'V', step: 1 },
    { id: 'Vo', label: 'Output Voltage', unit: 'V', step: 0.1 },
    { id: 'Po', label: 'Output Power', unit: 'W', step: 1 },
    { id: 'L', label: 'Inductor Value', unit: 'µH', step: 1 },
  ];
  
  const sharedFields = customFields.filter(f => ['fsw', 'Tj', 'Vgate'].includes(f.id));

  const renderModeButton = (buttonMode: typeof mode, label: string) => {
    const isActive = mode === buttonMode;
    return (
      <button 
        onClick={() => setMode(buttonMode)} 
        className={`px-4 py-2 text-sm font-medium rounded-t-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-gray-800
          ${isActive ? 'bg-gray-800 text-white' : 'text-gray-400 hover:bg-gray-700/50 hover:text-gray-200'}`}
      >
        {label}
      </button>
    );
  };

  return (
    <div>
      <h2 className="text-xl font-semibold text-white mb-2">2. Set Operating Conditions</h2>
      <p className="text-sm text-gray-400 mb-4">Select a mode and provide the conditions under which the transistor will operate.</p>
      
      <div className="border-b border-gray-700">
        <nav className="-mb-px flex space-x-2" aria-label="Tabs">
          {renderModeButton('Custom', 'Custom')}
          {renderModeButton('Buck', 'Buck Converter')}
          {renderModeButton('PSFB', 'PSFB')}
        </nav>
      </div>

      <div className="pt-6">
        {mode === 'Custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {customFields.map(field => (
              <InputField
                key={field.id}
                field={field}
                value={conditions[field.id]}
                onChange={handleChange}
              />
            ))}
          </div>
        )}

        {mode === 'Buck' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {buckSpecificFields.map(field => (
              <InputField
                key={field.id}
                field={field}
                value={buckInputs[field.id as keyof typeof buckInputs]}
                onChange={handleBuckChange}
              />
            ))}
            {sharedFields.map(field => (
              <InputField
                key={field.id}
                field={field}
                value={conditions[field.id]}
                onChange={handleChange}
              />
            ))}
          </div>
        )}

        {mode === 'PSFB' && (
          <div className="text-center py-8 bg-gray-900/50 rounded-lg">
            <p className="text-gray-400">Phase-Shifted Full-Bridge (PSFB) mode is currently under development.</p>
            <p className="text-gray-500 text-sm mt-2">Coming soon!</p>
          </div>
        )}
      </div>
    </div>
  );
};