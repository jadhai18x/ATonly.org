import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อระบบ',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F4F8EC] p-6">
          <div className="w-full max-w-md rounded-3xl border border-[#DFCBB0] bg-[#FFFDF7] p-6 text-center shadow-lg">
            <h1 className="font-display text-lg font-bold text-[#3B2818]">
              ไม่สามารถโหลดข้อมูลฟาร์มได้
            </h1>
            <p className="mt-2 text-xs text-[#6F553C] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 min-h-[42px] rounded-xl bg-amber-500 px-5 py-2 text-sm font-semibold text-amber-950 hover:bg-amber-400 cursor-pointer"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
