import AppHeader from "@/components/ui/AppHeader";
import PracticeRunner from "@/components/practice/PracticeRunner";
import { placementBank } from "@/lib/placement-bank";

export default function DiagnosticPage(){
  return <><AppHeader/><main className="app-main">
    <p className="app-eyebrow">TES DIAGNOSTIK SKD</p>
    <h1 className="page-title">Temukan titik mulai belajarmu</h1>
    <PracticeRunner day={1} placement={placementBank()}/>
  </main></>;
}
