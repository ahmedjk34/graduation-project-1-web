export function numericToLetterGrade(
  numeric: number | null | undefined
): string {
  if (numeric === null || numeric === undefined) {
    return "—";
  }

  const grade = Number(numeric);

  if (grade >= 4.0) return "A";
  else if (grade >= 3.75) return "A-";
  else if (grade >= 3.5) return "B+";
  else if (grade >= 3.0) return "B";
  else if (grade >= 2.75) return "B-";
  else if (grade >= 2.5) return "C+";
  else if (grade >= 2.0) return "C";
  else if (grade >= 1.75) return "C-";
  else if (grade >= 1.5) return "D+";
  else if (grade >= 1.0) return "D";
  else if (grade >= 0.75) return "D-";
  else return "E";
}

export function letterToNumericGrade(
  letter: string | null | undefined
): number {
  if (!letter || letter === "—") {
    return 0;
  }

  const normalized = letter.trim().toUpperCase();

  switch (normalized) {
    case "A":
      return 4.0;
    case "A-":
      return 3.75;
    case "B+":
      return 3.5;
    case "B":
      return 3.0;
    case "B-":
      return 2.75;
    case "C+":
      return 2.5;
    case "C":
      return 2.0;
    case "C-":
      return 1.75;
    case "D+":
      return 1.5;
    case "D":
      return 1.0;
    case "D-":
      return 0.75;
    case "E":
      return 0.0;
    default:
      return 0.0;
  }
}

export function formatAssignmentGrade(
  score: number | null | undefined,
  maxPoints: number = 100
): string {
  if (score === null || score === undefined) {
    return "—";
  }

  const numericScore = Number(score);
  return `${Math.round(numericScore)}/${maxPoints}`;
}
