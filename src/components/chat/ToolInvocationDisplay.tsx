import { Loader2, FilePlus, FilePen, Eye, Trash2, ArrowRightLeft, FileCode } from "lucide-react";

interface ToolInvocation {
  toolName: string;
  state: string;
  args?: Record<string, unknown>;
  result?: unknown;
}

interface ToolInvocationDisplayProps {
  tool: ToolInvocation;
}

interface ToolDisplayInfo {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}

function getDisplayInfo(tool: ToolInvocation): ToolDisplayInfo {
  const args = tool.args as { command?: string; path?: string; new_path?: string } | undefined;
  const command = args?.command;
  const path = args?.path;
  const fileName = path?.split("/").pop() || path;

  if (tool.toolName === "str_replace_editor") {
    switch (command) {
      case "create":
        return { icon: FilePlus, label: `Creating ${fileName}` };
      case "str_replace":
      case "insert":
        return { icon: FilePen, label: `Editing ${fileName}` };
      case "view":
        return { icon: Eye, label: `Reading ${fileName}` };
      default:
        return { icon: FileCode, label: `Modifying ${fileName}` };
    }
  }

  if (tool.toolName === "file_manager") {
    switch (command) {
      case "delete":
        return { icon: Trash2, label: `Deleting ${fileName}` };
      case "rename":
        const newName = (args?.new_path as string)?.split("/").pop();
        return { icon: ArrowRightLeft, label: `Renaming ${fileName} → ${newName}` };
      default:
        return { icon: FileCode, label: `Managing ${fileName}` };
    }
  }

  return { icon: FileCode, label: tool.toolName };
}

export function ToolInvocationDisplay({ tool }: ToolInvocationDisplayProps) {
  const isComplete = tool.state === "result" && tool.result != null;
  const { icon: Icon, label } = getDisplayInfo(tool);

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs border border-neutral-200">
      {isComplete ? (
        <Icon className="w-3.5 h-3.5 text-emerald-600" />
      ) : (
        <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
      )}
      <span className="text-neutral-700">{label}</span>
    </div>
  );
}
