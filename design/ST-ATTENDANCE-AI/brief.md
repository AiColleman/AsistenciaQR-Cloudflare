# Attendance analysis with Workers AI

The administrator sees a date range, a natural-language question with bounded supported intents, suggested questions, a model explanation, and independent monthly/level charts. The application supplies only numerical aggregates to the model. Monthly and level counts represent student-days, not unique students; level counts are not attendance percentages. The charts load independently of the AI response.

Review the static mockup at `public/design/attendance-ai-preview.html`. All displayed values are synthetic and the mockup is noninteractive. The candidate application component is `src/ui/screens/reports/AttendanceAiPanel.tsx`; final screen wiring requires the owner's explicit visual approval under AGENTS.md. No browser or frontend tests were run.

The 21st reference search returned [Advanced Stats](https://21st.dev/@uilayout.contact/components/advanced-stats) and [Stats Chart Tabs](https://21st.dev/@infiniterraetincelle/components/stats-chart-tabs); no additional package or paid code retrieval was used.

Owner authorized daily, weekly, monthly and custom date filters. Hoy selects the school day; Esta semana selects Monday through the school day; Este mes selects the first of the month through the school day. Day/week/month selections chart recorded days; a custom range charts months. Raw question text is not sent to Workers AI.

Owner approved integration and asked to improve graphs: "esta bien integralo, y eso de graficos meoralo". The integrated view shows a dated line chart with gaps for dates without observations and an accessible exact-values table, plus level comparison bars. Relative periods refresh with the school date and the report refresh token; pending AI requests are discarded when the underlying data refreshes. 21st inspiration: https://21st.dev/@olewandowski1/components/charts-4 (reference only, no package installed).
