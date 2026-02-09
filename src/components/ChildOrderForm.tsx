import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GraduationCap, School, User, Clock, BookOpen } from "lucide-react";

export interface ChildOrderInfo {
  schoolName: string;
  childName: string;
  grade: string;
  className: string;
  teacherName: string;
  collectTime: string;
}

interface ChildOrderFormProps {
  childInfo: ChildOrderInfo;
  onChange: (info: ChildOrderInfo) => void;
}

const GRADE_OPTIONS = [
  { value: "grade-r", label: "Grade R (Reception)" },
  { value: "grade-1", label: "Grade 1" },
  { value: "grade-2", label: "Grade 2" },
  { value: "grade-3", label: "Grade 3" },
  { value: "grade-4", label: "Grade 4" },
  { value: "grade-5", label: "Grade 5" },
  { value: "grade-6", label: "Grade 6" },
  { value: "grade-7", label: "Grade 7" },
];

export const ChildOrderForm = ({ childInfo, onChange }: ChildOrderFormProps) => {
  const handleChange = (field: keyof ChildOrderInfo, value: string) => {
    onChange({ ...childInfo, [field]: value });
  };

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-primary" />
          School Delivery Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* School Name */}
        <div className="space-y-2">
          <Label htmlFor="schoolName" className="flex items-center gap-2">
            <School className="h-4 w-4" />
            School Name *
          </Label>
          <Input
            id="schoolName"
            value={childInfo.schoolName}
            onChange={(e) => handleChange("schoolName", e.target.value)}
            placeholder="e.g., Greenwood Primary School"
            className="min-h-[44px]"
            maxLength={100}
            required
          />
        </div>

        {/* Child's Name */}
        <div className="space-y-2">
          <Label htmlFor="childName" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Child's Name *
          </Label>
          <Input
            id="childName"
            value={childInfo.childName}
            onChange={(e) => handleChange("childName", e.target.value)}
            placeholder="e.g., John Smith"
            className="min-h-[44px]"
            maxLength={100}
            required
          />
        </div>

        {/* Grade */}
        <div className="space-y-2">
          <Label htmlFor="grade" className="flex items-center gap-2">
            <BookOpen className="h-4 w-4" />
            Grade *
          </Label>
          <Select
            value={childInfo.grade}
            onValueChange={(value) => handleChange("grade", value)}
          >
            <SelectTrigger className="min-h-[44px]" id="grade">
              <SelectValue placeholder="Select grade" />
            </SelectTrigger>
            <SelectContent position="popper" sideOffset={4} className="z-[100]">
              {GRADE_OPTIONS.map((grade) => (
                <SelectItem key={grade.value} value={grade.value}>
                  {grade.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Class Name (Optional) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="className">Class (Optional)</Label>
            <Input
              id="className"
              value={childInfo.className}
              onChange={(e) => handleChange("className", e.target.value)}
              placeholder="e.g., 3A or Blue Class"
              className="min-h-[44px]"
              maxLength={50}
            />
          </div>

          {/* Teacher's Name (Optional) */}
          <div className="space-y-2">
            <Label htmlFor="teacherName">Teacher (Optional)</Label>
            <Input
              id="teacherName"
              value={childInfo.teacherName}
              onChange={(e) => handleChange("teacherName", e.target.value)}
              placeholder="e.g., Mrs. Johnson"
              className="min-h-[44px]"
              maxLength={100}
            />
          </div>
        </div>

        {/* Collection Time (Optional) */}
        <div className="space-y-2">
          <Label htmlFor="collectTime" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Preferred Delivery Time (Optional)
          </Label>
          <Input
            id="collectTime"
            type="time"
            value={childInfo.collectTime}
            onChange={(e) => handleChange("collectTime", e.target.value)}
            className="min-h-[44px]"
          />
          <p className="text-xs text-muted-foreground">
            When should we deliver? (e.g., break time, lunch)
          </p>
        </div>

        <p className="text-xs text-muted-foreground pt-2 border-t">
          * Required fields. School orders require card/EFT payment and delivery only.
        </p>
      </CardContent>
    </Card>
  );
};

export default ChildOrderForm;
