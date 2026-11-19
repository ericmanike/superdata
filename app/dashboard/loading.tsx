import React from "react";
import { Loader2 } from "lucide-react";

export default function Loader() {
  return (
    <div className="flex min-h-[40vh] w-full items-center justify-center py-12">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-9 w-9 animate-spin text-[#feb400]" />
        <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          Loading...
        </p>
      </div>
    </div>
  );
}

