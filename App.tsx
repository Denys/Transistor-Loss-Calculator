import React, { useState, useCallback } from 'react';
import { Header } from './components/Header';
import { FileUpload } from './components/FileUpload';
import { OperatingConditionsForm } from './components/OperatingConditionsForm';
import { ResultsDisplay } from './components/ResultsDisplay';
import { CalculatorIcon } from './components/icons/CalculatorIcon';
import type { OperatingConditions, DeviceParams, Losses } from './types';
import { fileToBase64 } from './utils/fileUtils';
import { extractParamsFromDatasheet } from './services/geminiService';

const App: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [operatingConditions, setOperatingConditions] = useState<OperatingConditions>({
    Udd: 400.0,
    Iavg: 15.0,
    Irms: 15.0,
    If_avg: 2.0,
    If_rms: 2.0,
    fsw: 50,
    duty: 0.5,
    Tj: 100.0,
    Vgate: 15.0,
    Ion: 15.0,
    Ioff: 15.0,
  });
  const [datasheetParams, setDatasheetParams] = useState<DeviceParams | null>(null);
  const [losses, setLosses] = useState<Losses | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (selectedFile: File) => {
    setFile(selectedFile);
    setLosses(null);
    setDatasheetParams(null);
    setError(null);
  };

  const handleCalculate = useCallback(async () => {
    if (!file) {
      setError('Please upload a datasheet file.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setLosses(null);
    setDatasheetParams(null);

    try {
      const base64Data = await fileToBase64(file);
      const fileData = {
        mimeType: file.type,
        data: base64Data,
      };

      const params = await extractParamsFromDatasheet(fileData);
      setDatasheetParams(params);
      
      const requiredParams: (keyof DeviceParams)[] = ['Rds_on_25', 'alpha_pct', 'Qrr', 'tri', 'tfu', 'tfi', 'tru', 'Qg', 'uD0', 'R_D', 'Coss'];
      for (const p of requiredParams) {
        if (params[p] === null || params[p] === undefined) {
            throw new Error(`Could not extract required parameter "${p}" from the datasheet. Cannot calculate losses.`);
        }
      }
      
      // All params are asserted as non-null after the check
      const dev = params as Required<DeviceParams>; 
      const op = operatingConditions;

      // 1. Rds_on corrected for temperature
      const rds_on_at_tj = dev.Rds_on_25 * (1.0 + dev.alpha_pct * (op.Tj - 25.0) / 100.0);

      // 2. Conduction losses
      const p_conduction_mosfet = Math.pow(op.Irms, 2) * rds_on_at_tj;
      const p_conduction_diode = (Math.pow(op.If_rms, 2) * dev.R_D) + (op.If_avg * dev.uD0);
      
      const f_sw_hz = op.fsw * 1000;
      
      // 3. Switching losses (overlap)
      const i_on_sw = op.Ion; 
      const i_off_sw = op.Ioff;

      const e_on = 0.5 * op.Udd * i_on_sw * (dev.tri + dev.tfu) + op.Udd * dev.Qrr;
      const e_off = 0.5 * op.Udd * i_off_sw * (dev.tfi + dev.tru);

      const p_switching = f_sw_hz * (e_on + e_off);

      // 4. Output Capacitance Loss (hard switching)
      const p_output_capacitance = 0.5 * dev.Coss * Math.pow(op.Udd, 2) * f_sw_hz;

      // 5. Gate drive losses
      const p_gate_drive = dev.Qg * op.Vgate * f_sw_hz;

      // 6. Total
      const p_total = p_conduction_mosfet + p_conduction_diode + p_switching + p_gate_drive + p_output_capacitance;

      setLosses({
        conduction_mosfet: p_conduction_mosfet,
        conduction_diode: p_conduction_diode,
        switching: p_switching,
        output_capacitance: p_output_capacitance,
        gate_drive: p_gate_drive,
        total: p_total,
        rds_on_at_tj: rds_on_at_tj,
        e_on: e_on,
        e_off: e_off,
      });

    } catch (err) {
      if (err instanceof Error) {
        setError(`Calculation failed: ${err.message}`);
      } else {
        setError('An unknown error occurred.');
      }
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [file, operatingConditions]);

  const isCalculateDisabled = !file || isLoading;

  return (
    <div className="min-h-screen bg-gray-900 font-sans flex flex-col items-center p-4 sm:p-6 lg:p-8">
      <div className="w-full max-w-7xl">
        <Header />
        <main className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700 flex flex-col gap-6">
            <FileUpload file={file} onFileSelect={handleFileSelect} />
            <OperatingConditionsForm 
              conditions={operatingConditions} 
              setConditions={setOperatingConditions} 
            />
            <button
              onClick={handleCalculate}
              disabled={isCalculateDisabled}
              className="w-full flex items-center justify-center gap-3 text-lg font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-600 disabled:cursor-not-allowed text-white py-3 px-6 rounded-lg transition-all duration-300 transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-indigo-500"
            >
              <CalculatorIcon />
              {isLoading ? 'Analyzing...' : 'Calculate Losses'}
            </button>
          </div>
          <div className="bg-gray-800/50 p-6 rounded-2xl shadow-lg border border-gray-700">
            <ResultsDisplay 
              losses={losses}
              isLoading={isLoading}
              error={error}
              datasheetParams={datasheetParams}
              operatingConditions={operatingConditions}
            />
          </div>
        </main>
      </div>
    </div>
  );
};

export default App;