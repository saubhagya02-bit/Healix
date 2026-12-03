import { useEffect, useState } from "react";
import { appointmentAPI, recordAPI } from "../../services/api";
import {
  PageHeader,
  LoadingSpinner,
  StatusBadge,
} from "../../components/common";
import { format } from "date-fns";

export default function DoctorPatients() {
  const [appointments, setAppointments] = useState([]);
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([appointmentAPI.getAll(), recordAPI.getAll()])
      .then(([a, r]) => {
        setAppointments(a.data);
        setRecords(r.data);
      })
      .finally(() => setLoading(false));
  }, []);

  // Build the patient list from confirmed/completed appointments AND records,
  // so a patient shows up as soon as the doctor confirms the appointment.
  const map = {};
  const ensure = (patient) => {
    if (!patient) return null;
    if (!map[patient.id]) {
      map[patient.id] = {
        ...patient,
        appointmentCount: 0,
        recordCount: 0,
        lastVisit: null,
        nextAppointment: null,
        nextStatus: null,
      };
    }
    return map[patient.id];
  };

  const now = new Date();
  appointments
    .filter((a) => a.status === "confirmed" || a.status === "completed")
    .forEach((a) => {
      const p = ensure(a.patient);
      if (!p) return;
      p.appointmentCount++;
      const when = new Date(a.appointment_date);
      if (a.status === "confirmed" && when >= now) {
        if (!p.nextAppointment || when < new Date(p.nextAppointment)) {
          p.nextAppointment = a.appointment_date;
          p.nextStatus = a.status;
        }
      }
      if (a.status === "completed") {
        if (!p.lastVisit || when > new Date(p.lastVisit)) {
          p.lastVisit = a.appointment_date;
        }
      }
    });

  records.forEach((r) => {
    const p = ensure(r.patient);
    if (!p) return;
    p.recordCount++;
    if (
      r.visit_date &&
      (!p.lastVisit || new Date(r.visit_date) > new Date(p.lastVisit))
    ) {
      p.lastVisit = r.visit_date;
    }
  });

  const patients = Object.values(map).sort((a, b) =>
    (a.user?.name || "").localeCompare(b.user?.name || ""),
  );

  return (
    <div>
      <PageHeader
        title="My Patients"
        subtitle="Patients with confirmed or completed appointments"
      />

      {loading ? (
        <LoadingSpinner />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {patients.length === 0 && (
            <p className="text-gray-400 text-sm col-span-3 text-center py-12">
              No patients yet. Confirm an appointment and the patient will
              appear here.
            </p>
          )}
          {patients.map((p) => (
            <div key={p.id} className="card hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <span className="text-sm font-semibold text-blue-700">
                    {p.user?.name?.charAt(0)?.toUpperCase()}
                  </span>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 text-sm truncate">
                    {p.user?.name}
                  </p>
                  <p className="text-xs text-gray-400 truncate">
                    {p.user?.email}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-gray-400">Gender:</span>
                  <span className="ml-1 capitalize text-gray-700">
                    {p.gender || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Blood:</span>
                  {p.blood_group ? (
                    <span className="ml-1 font-semibold text-red-600">
                      {p.blood_group}
                    </span>
                  ) : (
                    <span className="ml-1 text-gray-700">—</span>
                  )}
                </div>
                <div>
                  <span className="text-gray-400">Phone:</span>
                  <span className="ml-1 text-gray-700">{p.phone || "—"}</span>
                </div>
                <div>
                  <span className="text-gray-400">Appointments:</span>
                  <span className="ml-1 font-semibold text-blue-600">
                    {p.appointmentCount}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Records:</span>
                  <span className="ml-1 font-semibold text-blue-600">
                    {p.recordCount}
                  </span>
                </div>
                <div>
                  <span className="text-gray-400">Last Visit:</span>
                  <span className="ml-1 text-gray-700">
                    {p.lastVisit
                      ? format(new Date(p.lastVisit), "dd MMM yyyy")
                      : "—"}
                  </span>
                </div>
                {p.nextAppointment && (
                  <div className="col-span-2 flex items-center gap-2 pt-2 mt-1 border-t border-gray-100">
                    <span className="text-gray-400">Next:</span>
                    <span className="text-gray-700">
                      {format(
                        new Date(p.nextAppointment),
                        "dd MMM yyyy, HH:mm",
                      )}
                    </span>
                    <StatusBadge status={p.nextStatus} />
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
