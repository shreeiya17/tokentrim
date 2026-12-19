"use client";

import dynamic from "next/dynamic";

const WorkloadApp = dynamic(() => import("./WorkloadApp"), {
  ssr: false,
  loading: () => <p className="text-slate-700">Loading the calculator...</p>,
});

export default function WorkloadLoader() {
  return <WorkloadApp />;
}
