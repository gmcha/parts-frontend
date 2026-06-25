import { Link, useNavigate } from "react-router";

import { UserCreateForm } from "../components/UserCreateForm";

/** 사용자 등록 전용 페이지 (/users/new). 완료·취소 시 목록으로 돌아간다. */
export function UserCreatePage() {
  const navigate = useNavigate();
  const toList = () => navigate("/users");

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-sm text-muted-foreground">
          관리 ›{" "}
          <Link to="/users" className="hover:underline">
            사용자
          </Link>{" "}
          › 사용자 등록
        </p>
        <h1 className="mt-1 text-2xl font-bold">사용자 등록</h1>
      </div>
      <section className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <UserCreateForm onDone={toList} cancelLabel="목록으로" variant="page" />
      </section>
    </div>
  );
}
