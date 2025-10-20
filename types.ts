export interface DeviceParams {
  // On-State Resistance
  Rds_on_25: number | null;
  alpha_pct: number | null;

  // Gate Charge
  Qg: number | null;
  Qgs: number | null;
  Qgd: number | null;
  
  // Capacitances
  Ciss: number | null;
  Coss: number | null;
  Crss: number | null;

  // Switching times (for loss calculation)
  tri: number | null; 
  tfi: number | null; 
  tfu: number | null; 
  tru: number | null; 

  // Body Diode
  uD0: number | null;
  R_D: number | null;
  Qrr: number | null;
  trr: number | null;

  // Thermal
  Rth_JC: number | null;
}

export interface OperatingConditions {
  Udd: number;      
  Iavg: number;     
  Irms: number;     
  If_avg: number;   
  If_rms: number;   
  fsw: number;      
  duty: number;     
  Tj: number;       
  Vgate: number;
  Ion: number;
  Ioff: number;
}

export interface Losses {
  conduction_mosfet: number;
  conduction_diode: number;
  switching: number;
  output_capacitance: number;
  gate_drive: number;
  total: number;
  rds_on_at_tj: number;
  e_on: number;
  e_off: number;
}