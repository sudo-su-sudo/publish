/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// GEM-OS Logic Primitive Instruction Set (LPIS)
// A language-agnostic encoding designed for AI-to-VM communication.

export type Instruction = 
  | { op: 'PUSH', val: any }
  | { op: 'ADD' }
  | { op: 'SUB' }
  | { op: 'MUL' }
  | { op: 'DIV' }
  | { op: 'STORE', key: string }
  | { op: 'LOAD', key: string }
  | { op: 'CMP', condition: 'EQ' | 'GT' | 'LT' }
  | { op: 'JUMP', line: number }
  | { op: 'LOG', msg: string }
  | { op: 'HALT' };

export interface VMState {
  stack: any[];
  memory: Record<string, any>;
  pc: number; // Program Counter
  logs: string[];
  isHalted: boolean;
  error?: string;
}

export class LogicVM {
  private state: VMState = {
    stack: [],
    memory: {},
    pc: 0,
    logs: [],
    isHalted: false
  };

  constructor(private program: Instruction[]) {}

  step() {
    if (this.state.isHalted || this.state.pc >= this.program.length) {
      this.state.isHalted = true;
      return;
    }

    const inst = this.program[this.state.pc];
    try {
      switch (inst.op) {
        case 'PUSH':
          this.state.stack.push(inst.val);
          break;
        case 'ADD':
          const b = this.state.stack.pop();
          const a = this.state.stack.pop();
          this.state.stack.push(a + b);
          break;
        case 'STORE':
          this.state.memory[inst.key] = this.state.stack.pop();
          break;
        case 'LOAD':
          this.state.stack.push(this.state.memory[inst.key]);
          break;
        case 'LOG':
          this.state.logs.push(`${inst.msg}: ${JSON.stringify(this.state.stack[this.state.stack.length - 1])}`);
          break;
        case 'HALT':
          this.state.isHalted = true;
          break;
      }
      this.state.pc++;
    } catch (e: any) {
      this.state.error = e.message;
      this.state.isHalted = true;
    }
  }

  run(maxSteps = 100) {
    let steps = 0;
    while (!this.state.isHalted && steps < maxSteps) {
      this.step();
      steps++;
    }
    return this.state;
  }

  getState() {
    return this.state;
  }
}
