# Attendance analysis with Workers AI

The administrator sees a date range, a natural-language question with bounded supported intents, suggested questions, a model explanation, and independent monthly/level charts. The application supplies only numerical aggregates to the model. Monthly and level counts represent student-days, not unique students; level counts are not attendance percentages. The charts load independently of the AI response.

Review the static mockup at `public/design/attendance-ai-preview.html`. All displayed values are synthetic and the mockup is noninteractive. The candidate application component is `src/ui/screens/reports/AttendanceAiPanel.tsx`; final screen wiring requires the owner's explicit visual approval under AGENTS.md. No browser or frontend tests were run.

The 21st reference search returned [Advanced Stats](https://21st.dev/@uilayout.contact/components/advanced-stats) and [Stats Chart Tabs](https://21st.dev/@infiniterraetincelle/components/stats-chart-tabs); no additional package or paid code retrieval was used.

Owner authorized daily, weekly, monthly and custom date filters. Hoy selects the school day; Esta semana selects Monday through the school day; Este mes selects the first of the month through the school day. Day/week/month selections chart recorded days; a custom range charts months. Raw question text is not sent to Workers AI.
