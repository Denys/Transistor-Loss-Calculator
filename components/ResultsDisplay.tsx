import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Spinner } from './Spinner';
import type { Losses, DeviceParams, OperatingConditions } from '../types';

interface ResultsDisplayProps {
  losses: Losses | null;
  isLoading: boolean;
  error: string | null;
  datasheetParams: DeviceParams | null;
  operatingConditions: OperatingConditions;
}

const COLORS = ['#4f46e5', '#34d399', '#f59e0b', '#a855f7', '#ef4444'];

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-gray-700 p-2 border border-gray-600 rounded-md shadow-lg">
        <p className="label text-white">{`${payload[0].name} : ${payload[0].value.toFixed(3)} W (${payload[0].payload.percent.toFixed(1)}%)`}</p>
      </div>
    );
  }
  return null;
};

const ExtractedParameters: React.FC<{ params: DeviceParams, losses: Losses, op: OperatingConditions }> = ({ params, losses, op }) => {
    const renderParam = (label: string, value: number | null | undefined, unit: string, scale = 1, fixed = 2) => {
        if (value === null || value === undefined) return null;
        return (
            <>
                <span className="truncate" title={label}>{label}:</span>
                <span className="text-green-300">{(value * scale).toFixed(fixed)} {unit}</span>
            </>
        );
    };

    return (
        <div className="bg-gray-900/70 p-4 rounded-lg">
            <h3 className="text-lg font-semibold text-white mb-3">Extracted Device Parameters</h3>
            <div className="space-y-3 text-sm font-mono">
                {/* 1. On-State Resistance */}
                <div>
                    <h4 className="font-semibold text-indigo-300 mb-1">1. On-State Resistance (RDS(on))</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-400 pl-2">
                        {renderParam("Rds(on) @ 25°C", params.Rds_on_25, "mΩ", 1000, 1)}
                        {renderParam(`Rds(on) @ ${op.Tj}°C`, losses.rds_on_at_tj, "mΩ", 1000, 1)}
                        {renderParam("Temp Coeff (α)", params.alpha_pct, "%/100°C", 1, 1)}
                    </div>
                </div>

                {/* 2. Gate Charge Parameters */}
                <div>
                    <h4 className="font-semibold text-indigo-300 mb-1">2. Gate Charge Parameters</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-400 pl-2">
                        {renderParam("Total (Qg)", params.Qg, "nC", 1e9, 1)}
                        {renderParam("Gate-Source (Qgs)", params.Qgs, "nC", 1e9, 1)}
                        {renderParam("Gate-Drain (Qgd)", params.Qgd, "nC", 1e9, 1)}
                    </div>
                </div>

                {/* 3. Capacitance Parameters */}
                <div>
                    <h4 className="font-semibold text-indigo-300 mb-1">3. Capacitance Parameters</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-400 pl-2">
                        {renderParam("Input (Ciss)", params.Ciss, "pF", 1e12, 0)}
                        {renderParam("Output (Coss)", params.Coss, "pF", 1e12, 0)}
                        {renderParam("Reverse (Crss)", params.Crss, "pF", 1e12, 0)}
                    </div>
                </div>
                
                {/* 4. Switching Time Parameters */}
                <div>
                    <h4 className="font-semibold text-indigo-300 mb-1">4. Switching Time Parameters</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-400 pl-2">
                        {renderParam("Current Rise (tri)", params.tri, "ns", 1e9, 1)}
                        {renderParam("Voltage Fall (tfu)", params.tfu, "ns", 1e9, 1)}
                        {renderParam("Current Fall (tfi)", params.tfi, "ns", 1e9, 1)}
                        {renderParam("Voltage Rise (tru)", params.tru, "ns", 1e9, 1)}
                    </div>
                </div>

                {/* 5. Body Diode Parameters */}
                <div>
                    <h4 className="font-semibold text-indigo-300 mb-1">5. Body Diode Parameters</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-400 pl-2">
                        {renderParam("Fwd Voltage (uD0)", params.uD0, "V", 1, 2)}
                        {renderParam("Dynamic Res. (R_D)", params.R_D, "mΩ", 1000, 1)}
                        {renderParam("Rev. Recovery (Qrr)", params.Qrr, "nC", 1e9, 1)}
                        {renderParam("Rev. Recovery (trr)", params.trr, "ns", 1e9, 1)}
                    </div>
                </div>
                
                {/* 6. Thermal Parameters */}
                <div>
                    <h4 className="font-semibold text-indigo-300 mb-1">6. Thermal Parameters</h4>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-gray-400 pl-2">
                        {renderParam("Junction-Case (Rth_JC)", params.Rth_JC, "°C/W", 1, 2)}
                    </div>
                </div>
            </div>
        </div>
    );
};

const BreakdownRow: React.FC<{ formula: React.ReactNode; calculation: React.ReactNode; result: string; isSub?: boolean; isHeader?: boolean; }> = 
  ({ formula, calculation, result, isSub = false, isHeader = false }) => {
    if (isHeader) {
      return <div className="text-indigo-300 font-semibold text-base col-span-3 pb-2 pt-4 border-b-2 border-indigo-500/30 mb-2">{formula}</div>;
    }
    return (
      <>
        <div className={`py-2 pr-2 font-mono text-sm text-right ${isSub ? 'pl-4' : ''} text-gray-400`}>
          {formula}
        </div>
        <div className="py-2 px-2 font-mono text-sm text-gray-300 break-all">
          <span className="text-gray-500">= </span>{calculation}
        </div>
        <div className="py-2 pl-2 font-mono text-sm text-green-300 font-semibold text-left">
          <span className="text-gray-500">= </span>{result}
        </div>
      </>
    );
};

const LossBreakdown: React.FC<{
  losses: Required<Losses>;
  params: Required<DeviceParams>;
  op: OperatingConditions;
}> = ({ losses, params, op }) => {
  return (
    <div className="bg-gray-900/70 p-4 rounded-lg mt-4">
      <h3 className="text-lg font-semibold text-white mb-3">Detailed Loss Breakdown</h3>
      <div className="grid grid-cols-[max-content,1fr,max-content] gap-x-2 items-center">
        
        {/* Conduction Losses */}
        <BreakdownRow isHeader formula="Conduction Losses" />
        <BreakdownRow
          isSub
          formula={<>P<sub>cond,MOS</sub></>}
          calculation={<>{op.Irms.toFixed(2)}² A² &times; {losses.rds_on_at_tj.toFixed(4)} &#8486;</>}
          result={`${losses.conduction_mosfet.toFixed(3)} W`}
        />
        <BreakdownRow
          isSub
          formula={<>P<sub>cond,Diode</sub></>}
          calculation={<>({op.If_rms.toFixed(2)}² A² &times; {params.R_D.toFixed(4)} &#8486;) + ({op.If_avg.toFixed(2)} A &times; {params.uD0.toFixed(2)} V)</>}
          result={`${losses.conduction_diode.toFixed(3)} W`}
        />

        {/* Switching Losses */}
        <BreakdownRow isHeader formula="Switching Losses (Overlap)" />
        <BreakdownRow
          formula={<>P<sub>sw</sub></>}
          calculation={<>(E<sub>on</sub> + E<sub>off</sub>) &times; {op.fsw} kHz</>}
          result={`${losses.switching.toFixed(3)} W`}
        />
        <BreakdownRow
          isSub
          formula={<>E<sub>on</sub></>}
          calculation={<>0.5&times;{op.Udd}V&times;{op.Ion}A&times;({(params.tri*1e9).toFixed(1)}ns+{(params.tfu*1e9).toFixed(1)}ns) + ({op.Udd}V&times;{(params.Qrr*1e9).toFixed(1)}nC)</>}
          result={`${(losses.e_on*1e6).toFixed(3)} µJ`}
        />
        <BreakdownRow
          isSub
          formula={<>E<sub>off</sub></>}
          calculation={<>0.5&times;{op.Udd}V&times;{op.Ioff}A&times;({(params.tfi*1e9).toFixed(1)}ns+{(params.tru*1e9).toFixed(1)}ns)</>}
          result={`${(losses.e_off*1e6).toFixed(3)} µJ`}
        />

        {/* Output Capacitance Loss */}
        <BreakdownRow isHeader formula="Output Capacitance Loss" />
         <BreakdownRow
          formula={<>P<sub>oss</sub></>}
          calculation={<>0.5 &times; {(params.Coss * 1e12).toFixed(1)}pF &times; {op.Udd}² V² &times; {op.fsw} kHz</>}
          result={`${losses.output_capacitance.toFixed(3)} W`}
        />

        {/* Gate Drive Loss */}
        <BreakdownRow isHeader formula="Gate Drive Loss" />
        <BreakdownRow
          formula={<>P<sub>gate</sub></>}
          calculation={<>{(params.Qg * 1e9).toFixed(1)}nC &times; {op.Vgate}V &times; {op.fsw} kHz</>}
          result={`${losses.gate_drive.toFixed(3)} W`}
        />
      </div>
    </div>
  );
};


export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ losses, isLoading, error, datasheetParams, operatingConditions }) => {

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full">
          <Spinner />
          <p className="mt-4 text-lg text-gray-300">Analyzing datasheet and calculating...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-full text-center">
          <div className="bg-red-900/50 border border-red-700 text-red-300 p-4 rounded-lg max-w-md">
            <h3 className="font-semibold">Error</h3>
            <p className="text-sm break-words">{error}</p>
          </div>
        </div>
      );
    }
    
    if (losses && datasheetParams) {
      const data = [
        { name: 'MOSFET Conduction', value: losses.conduction_mosfet, percent: (losses.conduction_mosfet / losses.total) * 100 },
        { name: 'Diode Conduction', value: losses.conduction_diode, percent: (losses.conduction_diode / losses.total) * 100 },
        { name: 'Switching Loss', value: losses.switching, percent: (losses.switching / losses.total) * 100 },
        { name: 'Output Cap. Loss', value: losses.output_capacitance, percent: (losses.output_capacitance / losses.total) * 100 },
        { name: 'Gate Drive Loss', value: losses.gate_drive, percent: (losses.gate_drive / losses.total) * 100 },
      ].filter(item => item.value > 1e-6); // Filter out negligible losses for cleaner chart
      
      const requiredLosses = losses as Required<Losses>;
      const requiredParams = datasheetParams as Required<DeviceParams>;

      return (
        <div className="flex flex-col h-full">
          <div className="overflow-y-auto pr-2">
            <ExtractedParameters params={datasheetParams} losses={losses} op={operatingConditions} />
            <LossBreakdown losses={requiredLosses} params={requiredParams} op={operatingConditions} />
            <div className="mt-4 flex-grow flex flex-col">
                <h3 className="text-lg font-semibold text-white mb-2">Loss Breakdown Chart</h3>
                <div className="flex-grow min-h-[200px] md:min-h-[250px] bg-gray-900/70 p-4 rounded-lg">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie data={data} cx="50%" cy="50%" labelLine={false} outerRadius="80%" fill="#8884d8" dataKey="value" stroke="none">
                                {data.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                            <Legend wrapperStyle={{fontSize: "0.875rem"}}/>
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-700">
            <div className="text-center bg-gray-900/70 p-4 rounded-lg">
              <p className="text-gray-400 text-lg">Total Power Loss</p>
              <p className="text-4xl font-bold text-white tracking-tight">
                {losses.total.toFixed(3)} <span className="text-2xl font-medium text-gray-400">W</span>
              </p>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-center h-full text-center">
        <div className="text-gray-500">
          <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V7a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path>
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-300">Results will appear here</h3>
          <p className="mt-1 text-sm text-gray-500">Upload a datasheet and enter conditions to begin.</p>
        </div>
      </div>
    );
  };
  
  return (
    <div className="h-full flex flex-col">
      <h2 className="text-2xl font-bold text-white mb-4">Calculation Results</h2>
      <div className="bg-gray-900/50 p-4 rounded-lg flex-grow flex flex-col overflow-hidden">
          {renderContent()}
      </div>
    </div>
  );
};