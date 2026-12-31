import { Component, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { BsForm, BsFormField } from '@whiteink/ngxb/form';

@Component({
  selector: 'app-server-example',
  imports: [BsForm, BsFormField, FormField, FormRoot],
  template: `
    <form class="vstack gap-3" [formRoot]="fields" [bsForm]="fields">
      <bs-form-field label="Name of the team" help="The name “Tigers” is taken.">
        <input class="form-control" autocomplete="off" [formField]="fields.team" />
      </bs-form-field>
      <div>
        <button type="submit" class="btn-solid theme-primary" [disabled]="fields().submitting()">
          {{ fields().submitting() ? 'Sending…' : 'Send' }}
        </button>
      </div>
      <p class="mb-0" role="status">{{ sent() }}</p>
    </form>
  `,
})
export class ServerExample {
  protected readonly sent = signal('');
  protected readonly fields = form(
    signal({ team: 'Tigers' }),
    (path) => {
      required(path.team);
    },
    {
      submission: {
        // There is no server here, so it only acts as one.
        action: async (tree) => {
          this.sent.set('');
          await new Promise((done) => setTimeout(done, 600));
          const name = tree().value().team.trim();
          if (name.toLowerCase() === 'tigers') {
            const message = 'This name is taken. Choose another one.';
            return { kind: 'taken', message, fieldTree: tree.team };
          }
          this.sent.set(`Welcome, ${name}.`);
          return;
        },
      },
    },
  );
}
