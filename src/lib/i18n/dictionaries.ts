import type { Locale } from "@/types/database";

export interface Dictionary {
  appName: string;
  tagline: string;
  nav: {
    dashboard: string;
    transactions: string;
    budgets: string;
    categories: string;
    accounts: string;
    reports: string;
    settings: string;
    menu: string;
    logout: string;
    quickRecord: string;
  };
  common: {
    save: string;
    saving: string;
    cancel: string;
    delete: string;
    edit: string;
    archive: string;
    restore: string;
    create: string;
    reset: string;
    filter: string;
    search: string;
    loading: string;
    retry: string;
    close: string;
    confirm: string;
    all: string;
    active: string;
    inactive: string;
    archived: string;
    actions: string;
    optional: string;
    status: string;
    date: string;
    amount: string;
    description: string;
    category: string;
    account: string;
    type: string;
    noData: string;
    copied: string;
    copyLink: string;
  };
  auth: {
    loginTitle: string;
    loginSubtitle: string;
    registerTitle: string;
    registerSubtitle: string;
    forgotTitle: string;
    forgotSubtitle: string;
    resetTitle: string;
    resetSubtitle: string;
    email: string;
    password: string;
    confirmPassword: string;
    fullName: string;
    signIn: string;
    signUp: string;
    sendResetLink: string;
    updatePassword: string;
    forgotPasswordLink: string;
    noAccount: string;
    hasAccount: string;
    backToLogin: string;
    checkEmailNotice: string;
    passwordUpdated: string;
  };
  onboarding: {
    title: string;
    subtitle: string;
    workspaceName: string;
    workspaceType: string;
    currency: string;
    timezone: string;
    initialAccountSection: string;
    initialAccountName: string;
    initialAccountType: string;
    initialBalance: string;
    createWorkspaceBtn: string;
    pendingInvitesTitle: string;
    acceptInvite: string;
  };
  workspace: {
    switchWorkspace: string;
    createWorkspace: string;
    types: {
      personal: string;
      business: string;
      project: string;
      other: string;
    };
    roles: {
      owner: string;
      member: string;
    };
  };
  periods: {
    today: string;
    last7days: string;
    thisMonth: string;
    lastMonth: string;
    thisYear: string;
    custom: string;
    from: string;
    to: string;
    apply: string;
  };
  dashboard: {
    title: string;
    subtitle: string;
    totalIncome: string;
    totalExpense: string;
    netCashflow: string;
    totalBalance: string;
    periodHint: string;
    balanceHint: string;
    cashflowChartTitle: string;
    cashflowChartEmpty: string;
    expenseByCategoryTitle: string;
    expenseByCategoryEmpty: string;
    recentTransactionsTitle: string;
    viewAllTransactions: string;
    budgetSummaryTitle: string;
    viewAllBudgets: string;
    accountsOverviewTitle: string;
    noTransactionsYet: string;
    recordFirstTransaction: string;
  };
  transactions: {
    title: string;
    subtitle: string;
    addTransaction: string;
    editTransaction: string;
    types: {
      income: string;
      expense: string;
      transfer: string;
    };
    statuses: {
      posted: string;
      voided: string;
    };
    sourceAccount: string;
    destinationAccount: string;
    attachment: string;
    attachmentHint: string;
    viewAttachment: string;
    removeAttachment: string;
    voidAction: string;
    restoreAction: string;
    voidHint: string;
    transferNote: string;
    deleteConfirmTitle: string;
    deleteConfirmDesc: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyDesc: string;
    filteredEmptyTitle: string;
    filteredEmptyDesc: string;
    sortDateDesc: string;
    sortDateAsc: string;
    sortAmountDesc: string;
    sortAmountAsc: string;
    pageOf: string;
    previous: string;
    next: string;
  };
  accounts: {
    title: string;
    subtitle: string;
    addAccount: string;
    editAccount: string;
    openingBalance: string;
    currentBalance: string;
    formulaNote: string;
    types: {
      cash: string;
      bank: string;
      ewallet: string;
      business_account: string;
      other: string;
    };
    deactivate: string;
    activate: string;
    deleteBlocked: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  categories: {
    title: string;
    subtitle: string;
    addCategory: string;
    editCategory: string;
    incomeTab: string;
    expenseTab: string;
    icon: string;
    transactionCount: string;
    totalRecorded: string;
    showArchived: string;
    archiveBlocked: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  budgets: {
    title: string;
    subtitle: string;
    addBudget: string;
    editBudget: string;
    scope: string;
    allExpenses: string;
    periodType: string;
    monthly: string;
    customRange: string;
    monthLabel: string;
    budgetLimit: string;
    spent: string;
    remaining: string;
    exceededBy: string;
    statusSafe: string;
    statusWarning: string;
    statusExceeded: string;
    exclusionNote: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  reports: {
    title: string;
    subtitle: string;
    exportCsv: string;
    printPdf: string;
    incomeVsExpense: string;
    cashflowTrend: string;
    expenseByCategory: string;
    accountBalanceSummary: string;
    periodComparison: string;
    periodHistory: string;
    currentPeriod: string;
    previousPeriod: string;
    change: string;
    cashflowDisclaimer: string;
    printViewTitle: string;
    printNow: string;
    backToReports: string;
    generatedAt: string;
  };
  settings: {
    title: string;
    subtitle: string;
    profileSection: string;
    preferencesSection: string;
    appearanceSection: string;
    appearanceDesc: string;
    themeLight: string;
    themeLightDesc: string;
    themeDark: string;
    themeDarkDesc: string;
    themeSystem: string;
    themeSystemDesc: string;
    themeSavedLight: string;
    themeSavedDark: string;
    themeSavedSystem: string;
    themeActiveLabel: string;
    language: string;
    dateFormat: string;
    workspaceSection: string;
    membersSection: string;
    inviteEmail: string;
    inviteRole: string;
    sendInvite: string;
    pendingInvitations: string;
    revokeInvite: string;
    removeMember: string;
    ownerOnlyHint: string;
    backupSection: string;
    backupDesc: string;
    downloadCsvBackup: string;
    dangerSection: string;
    deleteWorkspaceTitle: string;
    deleteWorkspaceDesc: string;
    deleteWorkspaceConfirmLabel: string;
    deleteWorkspaceBtn: string;
    leaveWorkspaceBtn: string;
  };
  invite: {
    title: string;
    invitedTo: string;
    asRole: string;
    acceptBtn: string;
    loginToAccept: string;
    invalidOrExpired: string;
    wrongEmail: string;
    acceptedSuccess: string;
  };
}

const id: Dictionary = {
  appName: "FinTracker",
  tagline: "Catatan arus kas yang rapi, akurat, dan terpisah per ruang pencatatan.",
  nav: {
    dashboard: "Dashboard",
    transactions: "Transaksi",
    budgets: "Anggaran",
    categories: "Kategori",
    accounts: "Dompet & Akun",
    reports: "Laporan",
    settings: "Pengaturan",
    menu: "Menu",
    logout: "Keluar",
    quickRecord: "Catat Transaksi",
  },
  common: {
    save: "Simpan",
    saving: "Menyimpan...",
    cancel: "Batal",
    delete: "Hapus",
    edit: "Ubah",
    archive: "Arsipkan",
    restore: "Aktifkan Kembali",
    create: "Buat",
    reset: "Reset Filter",
    filter: "Filter",
    search: "Cari",
    loading: "Memuat data...",
    retry: "Coba Lagi",
    close: "Tutup",
    confirm: "Konfirmasi",
    all: "Semua",
    active: "Aktif",
    inactive: "Nonaktif",
    archived: "Diarsipkan",
    actions: "Aksi",
    optional: "Opsional",
    status: "Status",
    date: "Tanggal",
    amount: "Nominal",
    description: "Deskripsi / Catatan",
    category: "Kategori",
    account: "Akun / Dompet",
    type: "Jenis",
    noData: "Belum ada data.",
    copied: "Tautan disalin",
    copyLink: "Salin Tautan",
  },
  auth: {
    loginTitle: "Masuk ke FinTracker",
    loginSubtitle: "Kelola pencatatan pemasukan, pengeluaran, dan anggaran Anda.",
    registerTitle: "Buat Akun Baru",
    registerSubtitle: "Mulai mencatat keuangan pribadi, bisnis, atau proyek dalam satu tempat.",
    forgotTitle: "Pulihkan Kata Sandi",
    forgotSubtitle: "Masukkan email terdaftar untuk menerima tautan pengaturan ulang kata sandi.",
    resetTitle: "Atur Kata Sandi Baru",
    resetSubtitle: "Masukkan kata sandi baru minimal 8 karakter untuk akun Anda.",
    email: "Alamat Email",
    password: "Kata Sandi",
    confirmPassword: "Konfirmasi Kata Sandi",
    fullName: "Nama Lengkap",
    signIn: "Masuk",
    signUp: "Daftar Akun",
    sendResetLink: "Kirim Tautan Pemulihan",
    updatePassword: "Simpan Kata Sandi Baru",
    forgotPasswordLink: "Lupa kata sandi?",
    noAccount: "Belum punya akun?",
    hasAccount: "Sudah punya akun?",
    backToLogin: "Kembali ke halaman masuk",
    checkEmailNotice: "Periksa kotak masuk email Anda untuk tautan konfirmasi atau pemulihan.",
    passwordUpdated: "Kata sandi berhasil diperbarui. Silakan masuk kembali.",
  },
  onboarding: {
    title: "Siapkan Ruang Pencatatan Pertama",
    subtitle: "Pisahkan keuangan Pribadi, Bisnis, atau Proyek dengan akun dan kategori tersendiri.",
    workspaceName: "Nama Workspace",
    workspaceType: "Jenis Workspace",
    currency: "Mata Uang Utama",
    timezone: "Zona Waktu",
    initialAccountSection: "Dompet / Akun Awal (Opsional)",
    initialAccountName: "Nama Akun Awal",
    initialAccountType: "Jenis Akun",
    initialBalance: "Saldo Awal",
    createWorkspaceBtn: "Buat Workspace & Mulai",
    pendingInvitesTitle: "Undangan Workspace untuk Anda",
    acceptInvite: "Terima Undangan",
  },
  workspace: {
    switchWorkspace: "Pilih Workspace",
    createWorkspace: "Buat Workspace Baru",
    types: {
      personal: "Pribadi",
      business: "Bisnis",
      project: "Proyek",
      other: "Lainnya",
    },
    roles: {
      owner: "Pemilik",
      member: "Anggota",
    },
  },
  periods: {
    today: "Hari ini",
    last7days: "7 hari terakhir",
    thisMonth: "Bulan ini",
    lastMonth: "Bulan lalu",
    thisYear: "Tahun ini",
    custom: "Rentang kustom",
    from: "Dari",
    to: "Sampai",
    apply: "Terapkan",
  },
  dashboard: {
    title: "Ringkasan Keuangan",
    subtitle: "Angka arus kas mengikuti rentang tanggal aktif. Transfer dan transaksi batal tidak dihitung sebagai pemasukan atau pengeluaran.",
    totalIncome: "Total Pemasukan",
    totalExpense: "Total Pengeluaran",
    netCashflow: "Selisih Arus Kas",
    totalBalance: "Total Saldo Akun",
    periodHint: "Dalam periode terpilih",
    balanceHint: "Akumulasi saldo semua akun aktif",
    cashflowChartTitle: "Tren Arus Kas (Pemasukan vs Pengeluaran)",
    cashflowChartEmpty: "Belum ada transaksi pemasukan atau pengeluaran pada periode ini.",
    expenseByCategoryTitle: "Pengeluaran per Kategori",
    expenseByCategoryEmpty: "Belum ada pengeluaran tercatat pada periode ini.",
    recentTransactionsTitle: "Transaksi Terbaru",
    viewAllTransactions: "Lihat semua transaksi",
    budgetSummaryTitle: "Ringkasan Anggaran Aktif",
    viewAllBudgets: "Kelola anggaran",
    accountsOverviewTitle: "Saldo Dompet & Akun",
    noTransactionsYet: "Belum ada transaksi di workspace ini.",
    recordFirstTransaction: "Catat Transaksi Pertama",
  },
  transactions: {
    title: "Transaksi",
    subtitle: "Catat pemasukan, pengeluaran, dan transfer antar-akun dengan validasi otomatis.",
    addTransaction: "Tambah Transaksi",
    editTransaction: "Ubah Transaksi",
    types: {
      income: "Pemasukan",
      expense: "Pengeluaran",
      transfer: "Transfer",
    },
    statuses: {
      posted: "Tercatat",
      voided: "Dibatalkan",
    },
    sourceAccount: "Akun Asal",
    destinationAccount: "Akun Tujuan",
    attachment: "Bukti Transaksi",
    attachmentHint: "JPG, PNG, WebP, atau PDF (maks. 5 MB)",
    viewAttachment: "Lihat Bukti",
    removeAttachment: "Hapus Lampiran",
    voidAction: "Batalkan Transaksi",
    restoreAction: "Aktifkan Kembali",
    voidHint: "Transaksi dibatalkan tetap tersimpan sebagai riwayat, tetapi tidak memengaruhi saldo, anggaran, atau laporan.",
    transferNote: "Transfer hanya memindahkan saldo antar-akun dan tidak menambah pemasukan atau pengeluaran.",
    deleteConfirmTitle: "Hapus Transaksi Secara Permanen?",
    deleteConfirmDesc: "Data transaksi ini akan dihapus permanen dan saldo akun akan dihitung ulang otomatis. Gunakan status Dibatalkan jika ingin menyimpan jejak audit.",
    searchPlaceholder: "Cari deskripsi atau nama kategori...",
    emptyTitle: "Belum ada transaksi tercatat",
    emptyDesc: "Mulai catat pemasukan, pengeluaran, atau transfer antar-akun untuk melihat ringkasan arus kas.",
    filteredEmptyTitle: "Tidak ada transaksi yang cocok",
    filteredEmptyDesc: "Ubah kata kunci pencarian atau reset filter untuk melihat transaksi lainnya.",
    sortDateDesc: "Tanggal terbaru",
    sortDateAsc: "Tanggal terlama",
    sortAmountDesc: "Nominal terbesar",
    sortAmountAsc: "Nominal terkecil",
    pageOf: "Halaman {page} dari {total}",
    previous: "Sebelumnya",
    next: "Berikutnya",
  },
  accounts: {
    title: "Dompet & Akun",
    subtitle: "Saldo akhir dihitung konsisten dari saldo awal ditambah seluruh transaksi tercatat yang valid.",
    addAccount: "Tambah Akun",
    editAccount: "Ubah Akun",
    openingBalance: "Saldo Awal",
    currentBalance: "Saldo Saat Ini",
    formulaNote: "Rumus saldo: Saldo Awal + Pemasukan - Pengeluaran + Transfer Masuk - Transfer Keluar (transaksi batal dikecualikan).",
    types: {
      cash: "Tunai",
      bank: "Bank",
      ewallet: "E-wallet",
      business_account: "Rekening Bisnis",
      other: "Lainnya",
    },
    deactivate: "Nonaktifkan",
    activate: "Aktifkan",
    deleteBlocked: "Akun yang sudah memiliki transaksi tidak dapat dihapus. Nonaktifkan akun untuk menjaga akurasi riwayat saldo.",
    emptyTitle: "Belum ada dompet atau akun",
    emptyDesc: "Tambahkan minimal satu akun (misalnya Tunai, Bank, atau E-wallet) sebelum mencatat transaksi.",
  },
  categories: {
    title: "Kategori",
    subtitle: "Kelompokkan pemasukan dan pengeluaran agar laporan arus kas mudah ditelusuri.",
    addCategory: "Tambah Kategori",
    editCategory: "Ubah Kategori",
    incomeTab: "Pemasukan",
    expenseTab: "Pengeluaran",
    icon: "Ikon",
    transactionCount: "Jumlah Transaksi",
    totalRecorded: "Total Tercatat",
    showArchived: "Tampilkan kategori diarsipkan",
    archiveBlocked: "Kategori yang masih dipakai transaksi atau anggaran tidak dapat dihapus permanen. Gunakan fitur Arsipkan.",
    emptyTitle: "Belum ada kategori di grup ini",
    emptyDesc: "Tambahkan kategori baru untuk mulai mengelompokkan transaksi.",
  },
  budgets: {
    title: "Anggaran",
    subtitle: "Pantau batas pengeluaran bulanan atau rentang tanggal kustom secara transparan.",
    addBudget: "Buat Anggaran",
    editBudget: "Ubah Anggaran",
    scope: "Cakupan Anggaran",
    allExpenses: "Seluruh Pengeluaran",
    periodType: "Jenis Periode",
    monthly: "Bulanan",
    customRange: "Rentang Tanggal Kustom",
    monthLabel: "Bulan Anggaran",
    budgetLimit: "Batas Anggaran",
    spent: "Terpakai",
    remaining: "Sisa",
    exceededBy: "Melewati batas",
    statusSafe: "Aman",
    statusWarning: "Mendekati Batas",
    statusExceeded: "Melewati Batas",
    exclusionNote: "Hanya pengeluaran berstatus Tercatat dalam rentang tanggal anggaran yang dihitung. Transfer dan transaksi batal tidak masuk hitungan.",
    emptyTitle: "Belum ada anggaran dibuat",
    emptyDesc: "Buat anggaran keseluruhan atau per kategori pengeluaran untuk memantau batas belanja Anda.",
  },
  reports: {
    title: "Laporan & Analisis",
    subtitle: "Ringkasan arus kas berbasis transaksi valid dalam periode dan workspace terpilih.",
    exportCsv: "Ekspor CSV",
    printPdf: "Cetak / Simpan PDF",
    incomeVsExpense: "Pemasukan vs Pengeluaran",
    cashflowTrend: "Tren Arus Kas",
    expenseByCategory: "Pengeluaran per Kategori",
    accountBalanceSummary: "Ringkasan Saldo Akun (per akhir periode)",
    periodComparison: "Perbandingan dengan Periode Sebelumnya",
    periodHistory: "Riwayat Transaksi Periode Ini",
    currentPeriod: "Periode Aktif",
    previousPeriod: "Periode Sebelumnya",
    change: "Selisih",
    cashflowDisclaimer: "Catatan: Selisih arus kas menggambarkan arus kas masuk dikurangi arus kas keluar pada periode ini, bukan laba bersih akuntansi akrual.",
    printViewTitle: "Ringkasan Laporan Keuangan",
    printNow: "Cetak / Simpan sebagai PDF",
    backToReports: "Kembali ke Laporan",
    generatedAt: "Dibuat pada",
  },
  settings: {
    title: "Pengaturan",
    subtitle: "Atur profil, preferensi tampilan, anggota workspace, dan pencadangan data.",
    profileSection: "Profil Pengguna",
    preferencesSection: "Bahasa & Format Tanggal",
    appearanceSection: "Tampilan Aplikasi",
    appearanceDesc: "Pilih mode terang, mode gelap, atau sesuaikan otomatis dengan pengaturan perangkat Anda.",
    themeLight: "Mode Terang",
    themeLightDesc: "Latar kertas terang dengan kontras tinggi untuk pencatatan siang hari.",
    themeDark: "Mode Gelap",
    themeDarkDesc: "Permukaan gelap redup silau untuk kenyamanan mata di ruang minim cahaya.",
    themeSystem: "Ikuti Sistem",
    themeSystemDesc: "Menyesuaikan otomatis dengan preferensi tema sistem operasi perangkat.",
    themeSavedLight: "Mode terang diaktifkan.",
    themeSavedDark: "Mode gelap diaktifkan.",
    themeSavedSystem: "Tema disesuaikan mengikuti sistem perangkat.",
    themeActiveLabel: "Aktif",
    language: "Bahasa Aplikasi",
    dateFormat: "Format Tanggal",
    workspaceSection: "Pengaturan Workspace",
    membersSection: "Anggota Workspace & Undangan",
    inviteEmail: "Email Anggota",
    inviteRole: "Peran",
    sendInvite: "Buat Tautan Undangan",
    pendingInvitations: "Undangan Menunggu",
    revokeInvite: "Cabut",
    removeMember: "Keluarkan",
    ownerOnlyHint: "Hanya Pemilik workspace yang dapat mengubah pengaturan workspace, mengelola anggota, atau menghapus workspace.",
    backupSection: "Ekspor & Pencadangan Data",
    backupDesc: "Unduh seluruh riwayat transaksi pada workspace aktif dalam format CSV untuk arsip atau analisis lanjutan.",
    downloadCsvBackup: "Unduh Cadangan Transaksi (CSV)",
    dangerSection: "Zona Berbahaya",
    deleteWorkspaceTitle: "Hapus Workspace Ini",
    deleteWorkspaceDesc: "Menghapus workspace akan menghapus permanen seluruh transaksi, akun, kategori, anggaran, dan keanggotaan di dalamnya. Tindakan ini tidak dapat dibatalkan.",
    deleteWorkspaceConfirmLabel: "Ketik nama workspace untuk konfirmasi:",
    deleteWorkspaceBtn: "Hapus Workspace Permanen",
    leaveWorkspaceBtn: "Keluar dari Workspace",
  },
  invite: {
    title: "Undangan Bergabung ke Workspace",
    invitedTo: "Anda diundang untuk bergabung ke workspace",
    asRole: "dengan peran",
    acceptBtn: "Terima Undangan & Masuk",
    loginToAccept: "Masuk untuk Menerima Undangan",
    invalidOrExpired: "Tautan undangan tidak ditemukan, sudah digunakan, dicabut, atau kedaluwarsa.",
    wrongEmail: "Undangan ini ditujukan untuk email berbeda. Masuk menggunakan email yang diundang.",
    acceptedSuccess: "Berhasil bergabung ke workspace.",
  },
};

const en: Dictionary = {
  appName: "FinTracker",
  tagline: "Accurate, calm cashflow recording separated cleanly by workspace.",
  nav: {
    dashboard: "Dashboard",
    transactions: "Transactions",
    budgets: "Budgets",
    categories: "Categories",
    accounts: "Wallets & Accounts",
    reports: "Reports",
    settings: "Settings",
    menu: "Menu",
    logout: "Sign Out",
    quickRecord: "Record Transaction",
  },
  common: {
    save: "Save",
    saving: "Saving...",
    cancel: "Cancel",
    delete: "Delete",
    edit: "Edit",
    archive: "Archive",
    restore: "Restore",
    create: "Create",
    reset: "Reset Filters",
    filter: "Filter",
    search: "Search",
    loading: "Loading data...",
    retry: "Retry",
    close: "Close",
    confirm: "Confirm",
    all: "All",
    active: "Active",
    inactive: "Inactive",
    archived: "Archived",
    actions: "Actions",
    optional: "Optional",
    status: "Status",
    date: "Date",
    amount: "Amount",
    description: "Description / Notes",
    category: "Category",
    account: "Account / Wallet",
    type: "Type",
    noData: "No data yet.",
    copied: "Link copied",
    copyLink: "Copy Link",
  },
  auth: {
    loginTitle: "Sign in to FinTracker",
    loginSubtitle: "Track income, expenses, transfers, and budgets with precision.",
    registerTitle: "Create an Account",
    registerSubtitle: "Organize personal, business, or project finances in separate workspaces.",
    forgotTitle: "Reset Your Password",
    forgotSubtitle: "Enter your account email to receive a password recovery link.",
    resetTitle: "Set a New Password",
    resetSubtitle: "Choose a new password with at least 8 characters.",
    email: "Email Address",
    password: "Password",
    confirmPassword: "Confirm Password",
    fullName: "Full Name",
    signIn: "Sign In",
    signUp: "Create Account",
    sendResetLink: "Send Recovery Link",
    updatePassword: "Save New Password",
    forgotPasswordLink: "Forgot password?",
    noAccount: "Need an account?",
    hasAccount: "Already have an account?",
    backToLogin: "Back to sign in",
    checkEmailNotice: "Check your email inbox for the confirmation or recovery link.",
    passwordUpdated: "Password updated successfully. You can now sign in.",
  },
  onboarding: {
    title: "Create Your First Workspace",
    subtitle: "Keep Personal, Business, or Project finances isolated with dedicated accounts and categories.",
    workspaceName: "Workspace Name",
    workspaceType: "Workspace Type",
    currency: "Primary Currency",
    timezone: "Timezone",
    initialAccountSection: "Starting Wallet / Account (Optional)",
    initialAccountName: "Account Name",
    initialAccountType: "Account Type",
    initialBalance: "Opening Balance",
    createWorkspaceBtn: "Create Workspace & Continue",
    pendingInvitesTitle: "Workspace Invitations Waiting for You",
    acceptInvite: "Accept Invitation",
  },
  workspace: {
    switchWorkspace: "Switch Workspace",
    createWorkspace: "New Workspace",
    types: {
      personal: "Personal",
      business: "Business",
      project: "Project",
      other: "Other",
    },
    roles: {
      owner: "Owner",
      member: "Member",
    },
  },
  periods: {
    today: "Today",
    last7days: "Last 7 days",
    thisMonth: "This month",
    lastMonth: "Last month",
    thisYear: "This year",
    custom: "Custom range",
    from: "From",
    to: "To",
    apply: "Apply",
  },
  dashboard: {
    title: "Financial Overview",
    subtitle: "Cashflow totals follow the selected date range. Transfers and voided transactions are excluded from income and expenses.",
    totalIncome: "Total Income",
    totalExpense: "Total Expense",
    netCashflow: "Net Cashflow",
    totalBalance: "Total Account Balance",
    periodHint: "Within active period",
    balanceHint: "Combined balance of active accounts",
    cashflowChartTitle: "Cashflow Trend (Income vs Expense)",
    cashflowChartEmpty: "No income or expense recorded in this period.",
    expenseByCategoryTitle: "Expenses by Category",
    expenseByCategoryEmpty: "No expenses recorded in this period.",
    recentTransactionsTitle: "Recent Transactions",
    viewAllTransactions: "View all transactions",
    budgetSummaryTitle: "Active Budgets",
    viewAllBudgets: "Manage budgets",
    accountsOverviewTitle: "Wallets & Account Balances",
    noTransactionsYet: "No transactions recorded in this workspace yet.",
    recordFirstTransaction: "Record First Transaction",
  },
  transactions: {
    title: "Transactions",
    subtitle: "Record income, expenses, and inter-account transfers with server-side validation.",
    addTransaction: "Add Transaction",
    editTransaction: "Edit Transaction",
    types: {
      income: "Income",
      expense: "Expense",
      transfer: "Transfer",
    },
    statuses: {
      posted: "Posted",
      voided: "Voided",
    },
    sourceAccount: "From Account",
    destinationAccount: "To Account",
    attachment: "Receipt Attachment",
    attachmentHint: "JPG, PNG, WebP, or PDF (max 5 MB)",
    viewAttachment: "View Receipt",
    removeAttachment: "Remove Attachment",
    voidAction: "Void Transaction",
    restoreAction: "Restore to Posted",
    voidHint: "Voided transactions stay in history for auditability, but never affect account balances, budgets, or reports.",
    transferNote: "Transfers move money between accounts without inflating income or expense totals.",
    deleteConfirmTitle: "Permanently Delete Transaction?",
    deleteConfirmDesc: "This permanently removes the record and recalculates balances. Use Void instead if you want to keep an audit trail.",
    searchPlaceholder: "Search description or category...",
    emptyTitle: "No transactions recorded",
    emptyDesc: "Record your first income, expense, or account transfer to start tracking cashflow.",
    filteredEmptyTitle: "No matching transactions",
    filteredEmptyDesc: "Adjust your search query or reset filters to view other transactions.",
    sortDateDesc: "Newest date",
    sortDateAsc: "Oldest date",
    sortAmountDesc: "Largest amount",
    sortAmountAsc: "Smallest amount",
    pageOf: "Page {page} of {total}",
    previous: "Previous",
    next: "Next",
  },
  accounts: {
    title: "Wallets & Accounts",
    subtitle: "Every balance is derived from its opening balance plus all valid posted transactions.",
    addAccount: "Add Account",
    editAccount: "Edit Account",
    openingBalance: "Opening Balance",
    currentBalance: "Current Balance",
    formulaNote: "Balance formula: Opening Balance + Income - Expense + Transfers In - Transfers Out (voided rows excluded).",
    types: {
      cash: "Cash",
      bank: "Bank",
      ewallet: "E-wallet",
      business_account: "Business Account",
      other: "Other",
    },
    deactivate: "Deactivate",
    activate: "Activate",
    deleteBlocked: "Accounts referenced by transactions cannot be deleted. Deactivate the account to preserve ledger history.",
    emptyTitle: "No wallets or accounts yet",
    emptyDesc: "Add at least one account (such as Cash, Bank, or E-wallet) before recording transactions.",
  },
  categories: {
    title: "Categories",
    subtitle: "Organize income and expenses so reports stay transparent and traceable.",
    addCategory: "Add Category",
    editCategory: "Edit Category",
    incomeTab: "Income",
    expenseTab: "Expense",
    icon: "Icon",
    transactionCount: "Transactions",
    totalRecorded: "Total Recorded",
    showArchived: "Show archived categories",
    archiveBlocked: "Categories referenced by transactions or budgets cannot be deleted. Archive them instead.",
    emptyTitle: "No categories in this group",
    emptyDesc: "Create a category to classify your transactions.",
  },
  budgets: {
    title: "Budgets",
    subtitle: "Track monthly or custom spending limits across all expenses or specific categories.",
    addBudget: "Create Budget",
    editBudget: "Edit Budget",
    scope: "Budget Scope",
    allExpenses: "All Expenses",
    periodType: "Period Type",
    monthly: "Monthly",
    customRange: "Custom Date Range",
    monthLabel: "Budget Month",
    budgetLimit: "Budget Limit",
    spent: "Spent",
    remaining: "Remaining",
    exceededBy: "Exceeded by",
    statusSafe: "On Track",
    statusWarning: "Near Limit",
    statusExceeded: "Over Budget",
    exclusionNote: "Only posted expenses within the budget date range count toward utilization. Transfers and voided items are excluded.",
    emptyTitle: "No budgets created yet",
    emptyDesc: "Set an overall or per-category budget to monitor spending limits.",
  },
  reports: {
    title: "Reports & Analysis",
    subtitle: "Cashflow reports calculated strictly from posted transactions in the active period and workspace.",
    exportCsv: "Export CSV",
    printPdf: "Print / Save PDF",
    incomeVsExpense: "Income vs Expense",
    cashflowTrend: "Cashflow Trend",
    expenseByCategory: "Expense by Category",
    accountBalanceSummary: "Account Balance Summary (as of period end)",
    periodComparison: "Comparison with Previous Period",
    periodHistory: "Transaction History for Period",
    currentPeriod: "Active Period",
    previousPeriod: "Previous Period",
    change: "Difference",
    cashflowDisclaimer: "Note: Net cashflow reflects cash inflows minus cash outflows for this period, not accrual net profit.",
    printViewTitle: "Financial Report Summary",
    printNow: "Print / Save as PDF",
    backToReports: "Back to Reports",
    generatedAt: "Generated on",
  },
  settings: {
    title: "Settings",
    subtitle: "Manage your profile, language preferences, workspace members, and backups.",
    profileSection: "User Profile",
    preferencesSection: "Language & Date Format",
    appearanceSection: "Appearance",
    appearanceDesc: "Switch between light mode, dark mode, or follow your device preference automatically.",
    themeLight: "Light Mode",
    themeLightDesc: "Warm bright paper surfaces built for clear daytime bookkeeping.",
    themeDark: "Dark Mode",
    themeDarkDesc: "Low-glare warm charcoal surfaces comfortable in dim lighting.",
    themeSystem: "System",
    themeSystemDesc: "Automatically follows your operating system appearance setting.",
    themeSavedLight: "Light mode enabled.",
    themeSavedDark: "Dark mode enabled.",
    themeSavedSystem: "Theme set to follow your system.",
    themeActiveLabel: "Active",
    language: "App Language",
    dateFormat: "Date Format",
    workspaceSection: "Workspace Settings",
    membersSection: "Workspace Members & Invitations",
    inviteEmail: "Member Email",
    inviteRole: "Role",
    sendInvite: "Create Invite Link",
    pendingInvitations: "Pending Invitations",
    revokeInvite: "Revoke",
    removeMember: "Remove",
    ownerOnlyHint: "Only workspace Owners can edit workspace settings, manage members, or delete the workspace.",
    backupSection: "Export & Data Backup",
    backupDesc: "Download all transactions in the active workspace as a CSV file for backup or external analysis.",
    downloadCsvBackup: "Download Transaction Backup (CSV)",
    dangerSection: "Danger Zone",
    deleteWorkspaceTitle: "Delete This Workspace",
    deleteWorkspaceDesc: "Deleting this workspace permanently removes all transactions, accounts, categories, budgets, and memberships inside it. This cannot be undone.",
    deleteWorkspaceConfirmLabel: "Type the workspace name to confirm:",
    deleteWorkspaceBtn: "Permanently Delete Workspace",
    leaveWorkspaceBtn: "Leave Workspace",
  },
  invite: {
    title: "Workspace Invitation",
    invitedTo: "You have been invited to join",
    asRole: "with role",
    acceptBtn: "Accept Invitation & Open",
    loginToAccept: "Sign in to Accept Invitation",
    invalidOrExpired: "This invitation link was not found, has already been used, was revoked, or has expired.",
    wrongEmail: "This invitation belongs to a different email address. Sign in with the invited email.",
    acceptedSuccess: "You have joined the workspace.",
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return locale === "en" ? en : id;
}
