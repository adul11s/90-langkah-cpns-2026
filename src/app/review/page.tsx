import ReviewList from "@/components/review/ReviewList";
import AppHeader from "@/components/ui/AppHeader";

export default function ReviewPage() {
  return (
    <>
      <AppHeader />
      <main className="app-main">
      <h1 className="page-title">Review</h1>
      <ReviewList />
    </main>
    </>
  );
}
