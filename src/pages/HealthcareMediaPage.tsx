import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Box, Film, ArrowLeft, Cpu, Layers, ShieldCheck } from 'lucide-react';
import { IntelligentHealthcare3DScene } from '../components/three/IntelligentHealthcare3DScene';
import { HEALTHCARE_MODELS, HealthcareModelId } from '../components/three/healthcareModels';
import { HealthcareVideoShowcase } from '../components/media/HealthcareVideoShowcase';

const MODEL_NOTES: Record<
  HealthcareModelId,
  {
    architecture: string;
    clinicalRole: string;
    telemetry: string;
  }
> = {
  scanner: {
    architecture: 'Contoured clinical ceramic gantry with titanium bore collar and 6-pod emitter array',
    clinicalRole: 'Automated volumetric CT/MRI pre-screening with real-time slice alignment',
    telemetry: '128-slice reconstruction · Volumetric holographic scan plane',
  },
  helix: {
    architecture: 'Dual Catmull-Rom genomic backbone strands with instanced nucleotide bridges',
    clinicalRole: 'Pharmacogenomic interaction matching and neural triage pathway synthesis',
    telemetry: 'Synaptic node satellites · Multi-layer clinical decision scoring',
  },
  robotics: {
    architecture: 'Articulated 4-axis surgical & diagnostic pedestal arm with optical sensor head',
    clinicalRole: 'Contactless precision vitals capture and guided clinical positioning',
    telemetry: 'Continuous hemodynamic tracking · Dynamic kinematics gimbal',
  },
};

export const HealthcareMediaPage: React.FC = () => {
  const [selectedModel, setSelectedModel] = useState<HealthcareModelId>('scanner');
  const note = MODEL_NOTES[selectedModel];
  const activeMeta =
    HEALTHCARE_MODELS.find((m) => m.id === selectedModel) || HEALTHCARE_MODELS[0];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#2563EB]">
            <Cpu className="w-3.5 h-3.5" />
            <span>Intelligent Healthcare Visualization Studio</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-1">
            Interactive 3D Systems &amp; Clinical AI Briefings
          </h2>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Inspect real-time 3D medical hardware and molecular simulations alongside looping
            clinical briefings on AI triage, automated radiology, connected telemetry, and
            medication safety.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-[#F4F8FC] border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Dashboard
        </Link>
      </div>

      {/* Interactive 3D Viewport Section */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Box className="w-4 h-4 text-[#2563EB]" />
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Interactive 3D Clinical Models
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Active: <strong className="text-slate-800">{activeMeta.title}</strong>
          </span>
        </div>

        <IntelligentHealthcare3DScene
          heightClass="h-[460px] sm:h-[520px]"
          onModelChange={setSelectedModel}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-1">
              <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
              <span>Composite Structure</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{note.architecture}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-1">
              <Cpu className="w-3.5 h-3.5 text-[#0EA5E9]" />
              <span>Intelligent Healthcare Role</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{note.clinicalRole}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900 mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Simulation Parameters</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">{note.telemetry}</p>
          </div>
        </div>
      </section>

      {/* Intelligent Healthcare Video Briefings */}
      <section className="space-y-3 pt-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Film className="w-4 h-4 text-[#2563EB]" />
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Intelligent Healthcare Video Briefings
            </h3>
          </div>
          <span className="text-xs text-slate-500">4 playable chapters · WebM export ready</span>
        </div>

        <HealthcareVideoShowcase />
      </section>
    </div>
  );
};
