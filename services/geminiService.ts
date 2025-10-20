
import { GoogleGenAI, Type } from "@google/genai";
import type { DeviceParams } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const schema = {
  type: Type.OBJECT,
  properties: {
    Rds_on_25: {
      type: Type.NUMBER,
      description: "Typical On-state resistance (Rds(on)) in Ohms at 25°C. Find at Vgs=10V if possible. Convert mΩ to Ω (e.g., 15 mΩ is 0.015).",
    },
    alpha_pct: {
      type: Type.NUMBER,
      description: "Temperature coefficient for Rds(on) in percent per 100°C. Look for a graph of Rds(on) vs Temperature. If a graph is present, calculate the percentage increase from 25°C to 125°C. For example, if Rds(on) at 25°C is 10mΩ and at 125°C it is 16mΩ, the increase is 6mΩ, which is 60% of the 25°C value, so alpha_pct is 60. If not found, return a typical value of 60.",
    },
    Qrr: {
        type: Type.NUMBER,
        description: "Reverse Recovery Charge (Qrr) in Coulombs. Convert nC to C (e.g., 50 nC is 50e-9)."
    },
    tri: {
        type: Type.NUMBER,
        description: "Current Rise Time (tr(i) or tri) in seconds during turn-on. Convert ns to s (e.g., 30 ns is 30e-9)."
    },
    tfi: {
        type: Type.NUMBER,
        description: "Current Fall Time (tf(i) or tfi) in seconds during turn-off. Convert ns to s (e.g., 40 ns is 40e-9)."
    },
    tfu: {
        type: Type.NUMBER,
        description: "Voltage Fall Time (tf(v) or tfu) in seconds during turn-on. Convert ns to s (e.g., 30 ns is 30e-9)."
    },
    tru: {
        type: Type.NUMBER,
        description: "Voltage Rise Time (tr(v) or tru) in seconds during turn-off. Convert ns to s (e.g., 40 ns is 40e-9)."
    },
    Qg: {
        type: Type.NUMBER,
        description: "Total Gate Charge (Qg) in Coulombs. Convert nC to C (e.g., 30 nC is 30e-9)."
    },
    uD0: {
        type: Type.NUMBER,
        description: "Body Diode Forward Voltage (Vsd or Vf) at zero or low current, in Volts. Typically around 0.7-1.2V. Provide the typical value."
    },
    R_D: {
        type: Type.NUMBER,
        description: "Body Diode Dynamic Resistance in Ohms. If not explicitly stated, it can be estimated from the slope of the Vsd vs Isd graph. If not found, return 0.01."
    },
    Qgs: {
      type: Type.NUMBER,
      description: "Gate-to-Source Charge (Qgs) in Coulombs. Convert nC to C (e.g., 10 nC is 10e-9). If not found, return null.",
    },
    Qgd: {
      type: Type.NUMBER,
      description: "Gate-to-Drain Charge (Qgd) or 'Miller' Charge in Coulombs. Convert nC to C (e.g., 15 nC is 15e-9). If not found, return null.",
    },
    Ciss: {
      type: Type.NUMBER,
      description: "Input Capacitance (Ciss) in Farads. Convert pF to F (e.g., 1200 pF is 1200e-12). If not found, return null.",
    },
    Coss: {
      type: Type.NUMBER,
      description: "Output Capacitance (Coss) in Farads. Convert pF to F (e.g., 80 pF is 80e-12). If not found, return null.",
    },
    Crss: {
      type: Type.NUMBER,
      description: "Reverse Transfer Capacitance (Crss) in Farads. Convert pF to F (e.g., 5 pF is 5e-12). If not found, return null.",
    },
    trr: {
        type: Type.NUMBER,
        description: "Reverse Recovery Time (trr) in seconds. Convert ns to s (e.g., 60 ns is 60e-9). If not found, return null."
    },
    Rth_JC: {
      type: Type.NUMBER,
      description: "Thermal Resistance, Junction-to-Case (RthJC or RθJC) in °C/W or K/W. If not found, return null.",
    }
  },
  required: ["Rds_on_25", "alpha_pct", "Qrr", "tri", "tfi", "tfu", "tru", "Qg", "uD0", "R_D"],
};

export const extractParamsFromDatasheet = async (file: { mimeType: string, data: string }): Promise<DeviceParams> => {
  const model = "gemini-2.5-flash";

  const prompt = `
    Analyze the provided transistor datasheet. Your task is to extract several key parameters required for loss calculation.
    Follow these instructions carefully for each parameter:
    1.  Find the 'typical' value if available, otherwise use the 'maximum' value.
    2.  Prioritize values specified at standard test conditions (e.g., Vgs = 10V).
    3.  Convert all units to the base SI unit as specified in the description (e.g., mΩ to Ω, nC to C, ns to s).
    4.  If a parameter cannot be found, return null for its field. For alpha_pct and R_D, use the suggested default if not found.
    5.  Return the values in the specified JSON format.
  `;
  
  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: file },
          { text: prompt },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema,
      },
    });

    const jsonText = response.text.trim();
    const parsedJson = JSON.parse(jsonText) as DeviceParams;
    
    // Basic validation
    if (parsedJson.Rds_on_25 === undefined || parsedJson.Qg === undefined) {
        throw new Error("Invalid or incomplete data received from API.");
    }

    return parsedJson;
  } catch (error) {
    console.error("Error calling Gemini API:", error);
    throw new Error("Failed to analyze the datasheet. The document might be unreadable or required parameters could not be found.");
  }
};